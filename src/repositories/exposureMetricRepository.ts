/**
 * What this file does: Stores aggregate flag exposure counts and reads dashboard-level metrics.
 * What calls it: src/services/exposureMetricService.ts.
 * What it calls: src/lib/db.ts.
 * One thing a junior engineer would likely get wrong: Logging every single exposure row forever when the product really needs cheap aggregate reads for operators.
 */
import { type Environment } from "@prisma/client";

import { prisma } from "@/lib/db";

export async function incrementExposureMetric(input: {
  featureFlagId: string;
  flagVersionId: string;
  serviceAccountId?: string;
  environment: Environment;
  variant: string;
  dateBucket: Date;
}) {
  const uniqueKey = {
    featureFlagId: input.featureFlagId,
    flagVersionId: input.flagVersionId,
    serviceAccountId: input.serviceAccountId ?? null,
    environment: input.environment,
    variant: input.variant,
    dateBucket: input.dateBucket,
  };

  return prisma.exposureMetric.upsert({
    where: {
      featureFlagId_flagVersionId_serviceAccountId_environment_variant_dateBucket: uniqueKey,
    },
    create: {
      ...uniqueKey,
      count: 1,
      lastEvaluatedAt: new Date(),
    },
    update: {
      count: { increment: 1 },
      lastEvaluatedAt: new Date(),
    },
  });
}

export async function getExposureSummary() {
  // ⚠️ SENIOR NOTE: Aggregating a bounded time window in the database keeps the dashboard cheap even if evaluator traffic gets hot.
  return prisma.featureFlag.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      key: true,
      name: true,
      status: true,
      isKillSwitched: true,
      activeVersion: {
        select: {
          id: true,
          versionNumber: true,
        },
      },
      metrics: {
        where: {
          dateBucket: {
            gte: startOfUtcDay(new Date(Date.now() - 1000 * 60 * 60 * 24 * 7)),
          },
        },
        select: {
          environment: true,
          variant: true,
          count: true,
        },
      },
    },
  });
}

function startOfUtcDay(date: Date) {
  const next = new Date(date);
  next.setUTCHours(0, 0, 0, 0);
  return next;
}
