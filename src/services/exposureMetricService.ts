/**
 * What this file does: Records aggregate exposure counts and prepares dashboard-friendly metric views.
 * What calls it: src/services/evaluationService.ts and src/app/api/metrics/summary/route.ts.
 * What it calls: src/repositories/exposureMetricRepository.ts and src/services/dateService.ts.
 * One thing a junior engineer would likely get wrong: Building dashboard summaries in the React layer instead of shaping the data once in the backend.
 */
import { type Environment } from "@prisma/client";

import {
  getExposureSummary,
  incrementExposureMetric,
} from "@/repositories/exposureMetricRepository";
import { startOfUtcDay } from "@/services/dateService";

export async function recordExposureMetric(input: {
  featureFlagId: string;
  flagVersionId: string;
  serviceAccountId?: string;
  environment: Environment;
  variant: string;
}) {
  // ⚠️ SENIOR NOTE: Metrics writes happen after evaluation succeeds so authorization failures do not pollute operator reporting.
  await incrementExposureMetric({
    ...input,
    dateBucket: startOfUtcDay(new Date()),
  });
}

export async function getDashboardMetrics() {
  const flags = await getExposureSummary();

  return flags.map((flag) => {
    const totalExposures = flag.metrics.reduce((sum, metric) => sum + metric.count, 0);

    return {
      id: flag.id,
      key: flag.key,
      name: flag.name,
      status: flag.status,
      isKillSwitched: flag.isKillSwitched,
      activeVersionNumber: flag.activeVersion?.versionNumber ?? null,
      totalExposures,
      metrics: flag.metrics,
    };
  });
}
