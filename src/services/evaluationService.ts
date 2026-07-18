/**
 * What this file does: Evaluates feature flags in real time, applies dependency checks, caches hot decisions, and records exposure metrics.
 * What calls it: src/app/api/sdk/evaluate/route.ts.
 * What it calls: Feature flag repository reads, segment matching helpers, rollout bucketing, caches, and exposure metric recording.
 * One thing a junior engineer would likely get wrong: Treating dependency checks as a UI concern instead of enforcing them inside the evaluator that every service uses.
 */
import { type Environment, type Prisma } from "@prisma/client";

import { InMemoryCache } from "@/lib/cache/inMemoryCache";
import { computeRolloutBucket } from "@/lib/flags/bucketing";
import { matchesSegment } from "@/lib/flags/segments";
import { ConflictError } from "@/lib/http/errors";
import { segmentRuleSchema } from "@/lib/validation/segmentSchemas";
import { getFeatureFlagByKeyWithActiveVersion } from "@/repositories/featureFlagRepository";
import { recordExposureMetric } from "@/services/exposureMetricService";

type EvaluationInput = {
  flagKey: string;
  environment: Environment;
  subject: {
    key: string;
    attributes: Record<string, string | number | boolean | string[] | null>;
  };
  serviceAccount?: {
    id: string;
    slug: string;
    allowedEnvironments: string[];
  };
};

export type EvaluationResult = {
  flagKey: string;
  enabled: boolean;
  variant: string;
  reason:
    | "ROLLOUT_MATCH"
    | "NO_MATCHING_RULE"
    | "FLAG_NOT_FOUND"
    | "NO_ACTIVE_VERSION"
    | "KILL_SWITCH"
    | "DEPENDENCY_BLOCKED";
  versionNumber: number | null;
  fromCache: boolean;
  dependencies: Array<{ key: string; satisfied: boolean; requiredVariant?: string }>;
  payload: Prisma.JsonValue | null;
};

const snapshotCache = new InMemoryCache<Awaited<ReturnType<typeof getFeatureFlagByKeyWithActiveVersion>>>();
const decisionCache = new InMemoryCache<EvaluationResult>();

export async function evaluateFlag(input: EvaluationInput, trail = new Set<string>()): Promise<EvaluationResult> {
  const snapshot = await loadFlagSnapshot(input.flagKey);

  if (!snapshot) {
    return {
      flagKey: input.flagKey,
      enabled: false,
      variant: "off",
      reason: "FLAG_NOT_FOUND",
      versionNumber: null,
      fromCache: false,
      dependencies: [],
      payload: null,
    };
  }

  if (!snapshot.activeVersion) {
    return {
      flagKey: input.flagKey,
      enabled: false,
      variant: "off",
      reason: "NO_ACTIVE_VERSION",
      versionNumber: null,
      fromCache: false,
      dependencies: [],
      payload: null,
    };
  }

  if (snapshot.isKillSwitched) {
    return {
      flagKey: input.flagKey,
      enabled: false,
      variant: "off",
      reason: "KILL_SWITCH",
      versionNumber: snapshot.activeVersion.versionNumber,
      fromCache: false,
      dependencies: [],
      payload: null,
    };
  }

  const cacheKey = buildDecisionCacheKey({
    flagKey: input.flagKey,
    versionId: snapshot.activeVersion.id,
    environment: input.environment,
    subjectKey: input.subject.key,
    attributes: input.subject.attributes,
  });

  const cached = decisionCache.get(cacheKey);
  if (cached) {
    await recordExposureMetric({
      featureFlagId: snapshot.id,
      flagVersionId: snapshot.activeVersion.id,
      serviceAccountId: input.serviceAccount?.id,
      environment: input.environment,
      variant: cached.variant,
    });

    return {
      ...cached,
      fromCache: true,
    };
  }

  if (trail.has(input.flagKey)) {
    throw new ConflictError(`Circular flag dependency detected for ${input.flagKey}`);
  }

  trail.add(input.flagKey);

  const dependencyResults: EvaluationResult["dependencies"] = [];
  for (const dependency of snapshot.activeVersion.dependencies) {
    const dependencyResult = await evaluateFlag(
      {
        ...input,
        flagKey: dependency.requiredFlag.key,
      },
      new Set(trail),
    );

    const satisfied =
      dependencyResult.enabled &&
      (!dependency.requiredVariant || dependency.requiredVariant === dependencyResult.variant);

    dependencyResults.push({
      key: dependency.requiredFlag.key,
      satisfied,
      requiredVariant: dependency.requiredVariant ?? undefined,
    });

    if (!satisfied) {
      const blockedResult: EvaluationResult = {
        flagKey: input.flagKey,
        enabled: false,
        variant: "off",
        reason: "DEPENDENCY_BLOCKED",
        versionNumber: snapshot.activeVersion.versionNumber,
        fromCache: false,
        dependencies: dependencyResults,
        payload: null,
      };

      decisionCache.set(cacheKey, blockedResult, 5_000);
      await recordExposureMetric({
        featureFlagId: snapshot.id,
        flagVersionId: snapshot.activeVersion.id,
        serviceAccountId: input.serviceAccount?.id,
        environment: input.environment,
        variant: blockedResult.variant,
      });

      return blockedResult;
    }
  }

  const bucket = computeRolloutBucket(input.flagKey, input.subject.key);
  // ⚠️ SENIOR NOTE: The same subject must keep landing in the same bucket across requests, or percentage rollout becomes user-visible flapping.
  const matchingRule = snapshot.activeVersion.rolloutRules.find((rule) => {
    if (rule.environment !== input.environment || !rule.enabled) {
      return false;
    }

    if (rule.segment?.rules) {
      const parsedRules = segmentRuleSchema.array().parse(rule.segment.rules);
      if (!matchesSegment(parsedRules, input.subject.attributes)) {
        return false;
      }
    }

    return bucket < rule.percentage;
  });

  const result: EvaluationResult = {
    flagKey: input.flagKey,
    enabled: Boolean(matchingRule),
    variant: matchingRule?.variant ?? "off",
    reason: matchingRule ? "ROLLOUT_MATCH" : "NO_MATCHING_RULE",
    versionNumber: snapshot.activeVersion.versionNumber,
    fromCache: false,
    dependencies: dependencyResults,
    payload: matchingRule?.payload ?? null,
  };

  decisionCache.set(cacheKey, result, 5_000);
  await recordExposureMetric({
    featureFlagId: snapshot.id,
    flagVersionId: snapshot.activeVersion.id,
    serviceAccountId: input.serviceAccount?.id,
    environment: input.environment,
    variant: result.variant,
  });

  return result;
}

export function invalidateFlagCaches(flagKey?: string) {
  if (!flagKey) {
    snapshotCache.invalidate();
    decisionCache.invalidate();
    return;
  }

  snapshotCache.invalidate(`${flagKey}:`);
  decisionCache.invalidate(`${flagKey}:`);
}

async function loadFlagSnapshot(flagKey: string) {
  const cacheKey = `${flagKey}:snapshot`;
  const cached = snapshotCache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const snapshot = await getFeatureFlagByKeyWithActiveVersion(flagKey);
  snapshotCache.set(cacheKey, snapshot, 15_000);
  return snapshot;
}

function buildDecisionCacheKey(input: {
  flagKey: string;
  versionId: string;
  environment: Environment;
  subjectKey: string;
  attributes: Record<string, string | number | boolean | string[] | null>;
}) {
  const normalizedAttributes = JSON.stringify(
    Object.entries(input.attributes).sort(([left], [right]) => left.localeCompare(right)),
  );

  return `${input.flagKey}:${input.versionId}:${input.environment}:${input.subjectKey}:${normalizedAttributes}`;
}
