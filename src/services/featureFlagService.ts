/**
 * What this file does: Owns flag creation, publishing, kill switches, rollback, and the validation that makes those writes safe.
 * What calls it: Flag admin routes in src/app/api/flags/**/route.ts.
 * What it calls: Validation schemas, feature flag repository functions, and Prisma transactions.
 * One thing a junior engineer would likely get wrong: Updating rollout rules in place and losing the exact config operators need for rollback and audit.
 */
import crypto from "node:crypto";

import { Environment, FlagStatus, Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { ConflictError, NotFoundError } from "@/lib/http/errors";
import {
  createFlagSchema,
  publishVersionSchema,
  rollbackSchema,
  toggleKillSwitchSchema,
} from "@/lib/validation/featureFlagSchemas";
import {
  createFlagWithInitialVersion,
  createPublishedVersion,
  findFlagsByKeys,
  getFeatureFlagById,
  listFeatureFlags,
  rollbackFlag,
  setKillSwitch,
} from "@/repositories/featureFlagRepository";

type ParsedDependency = {
  requiredFlagKey: string;
  requiredVariant?: string;
};

export async function listAllFeatureFlags() {
  return listFeatureFlags();
}

export async function getFeatureFlagDetails(flagId: string) {
  const flag = await getFeatureFlagById(flagId);

  if (!flag) {
    throw new NotFoundError("Feature flag not found");
  }

  return flag;
}

export async function createFeatureFlag(input: unknown, actorId: string) {
  const parsed = createFlagSchema.parse(input);
  assertUniqueRulePriority(parsed.rolloutRules);
  const dependencyMap = await resolveDependencyKeys(parsed.dependencies);

  try {
    return await prisma.$transaction(async (tx) => {
      return createFlagWithInitialVersion(tx, {
        key: parsed.key,
        name: parsed.name,
        description: parsed.description,
        status: parsed.publishImmediately ? FlagStatus.ACTIVE : FlagStatus.DRAFT,
        createdById: actorId,
        changelog: parsed.changelog,
        configChecksum: buildChecksum(parsed),
        publishedById: parsed.publishImmediately ? actorId : undefined,
        publishImmediately: parsed.publishImmediately,
        rolloutRules: parsed.rolloutRules.map(toRolloutRuleCreate),
        dependencies: parsed.dependencies.map((dependency) => ({
          requiredFlagId: dependencyMap.get(dependency.requiredFlagKey)!,
          requiredVariant: dependency.requiredVariant,
        })),
      });
    });
  } catch (error) {
    throw new ConflictError(
      error instanceof Error ? "Flag key already exists or references invalid data" : "Unable to create feature flag",
    );
  }
}

export async function publishFlagVersion(flagId: string, input: unknown, actorId: string) {
  const parsed = publishVersionSchema.parse(input);
  assertUniqueRulePriority(parsed.rolloutRules);
  const dependencyMap = await resolveDependencyKeys(parsed.dependencies);

  const existing = await getFeatureFlagById(flagId);
  if (!existing) {
    throw new NotFoundError("Feature flag not found");
  }

  await prisma.$transaction(async (tx) => {
    await createPublishedVersion(tx, {
      flagId,
      changelog: parsed.changelog,
      configChecksum: buildChecksum(parsed),
      publishedById: actorId,
      rolloutRules: parsed.rolloutRules.map(toRolloutRuleCreate),
      dependencies: parsed.dependencies.map((dependency) => ({
        requiredFlagId: dependencyMap.get(dependency.requiredFlagKey)!,
        requiredVariant: dependency.requiredVariant,
      })),
    });
  });

  return getFeatureFlagDetails(flagId);
}

export async function setFlagKillSwitch(flagId: string, input: unknown) {
  const parsed = toggleKillSwitchSchema.parse(input);
  return setKillSwitch(flagId, parsed.isKillSwitched);
}

export async function rollbackFeatureFlag(flagId: string, input: unknown) {
  const parsed = rollbackSchema.parse(input);
  const flag = await getFeatureFlagById(flagId);

  if (!flag) {
    throw new NotFoundError("Feature flag not found");
  }

  const targetVersion = flag.versions.find((version) => version.id === parsed.targetVersionId);

  // ⚠️ SENIOR NOTE: Rollback must verify version ownership against the flag ID, or one malformed request could repoint a flag to another flag's config.
  if (!targetVersion || !targetVersion.isPublished) {
    throw new ConflictError("Rollback target must be a published version of this flag");
  }

  await rollbackFlag(flagId, parsed.targetVersionId);

  return getFeatureFlagDetails(flagId);
}

async function resolveDependencyKeys(dependencies: ParsedDependency[]) {
  const uniqueKeys = [...new Set(dependencies.map((dependency) => dependency.requiredFlagKey))];

  if (uniqueKeys.length === 0) {
    return new Map<string, string>();
  }

  const flags = await findFlagsByKeys(uniqueKeys);
  const dependencyMap = new Map(flags.map((flag) => [flag.key, flag.id]));

  const missing = uniqueKeys.filter((key) => !dependencyMap.has(key));
  if (missing.length > 0) {
    throw new ConflictError(`Unknown dependency flags: ${missing.join(", ")}`);
  }

  return dependencyMap;
}

function assertUniqueRulePriority(
  rules: Array<{ environment: string; priority: number }>,
) {
  const seen = new Set<string>();

  for (const rule of rules) {
    const compositeKey = `${rule.environment}:${rule.priority}`;
    if (seen.has(compositeKey)) {
      throw new ConflictError(`Duplicate rollout priority ${rule.priority} in ${rule.environment}`);
    }

    seen.add(compositeKey);
  }
}

function buildChecksum(input: unknown) {
  return crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

function toRolloutRuleCreate(rule: {
  environment: Environment;
  priority: number;
  percentage: number;
  variant: string;
  enabled: boolean;
  payload?: Record<string, unknown>;
  segmentId?: string;
}) {
  return {
    environment: rule.environment,
    priority: rule.priority,
    percentage: rule.percentage,
    variant: rule.variant,
    enabled: rule.enabled,
    payload: (rule.payload ?? Prisma.JsonNull) as Prisma.InputJsonValue,
    segmentId: rule.segmentId,
  };
}
