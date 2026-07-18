/**
 * What this file does: Rolls a flag back to a previously published version and clears hot evaluator cache entries.
 * What calls it: src/hooks/useFeatureFlags.ts.
 * What it calls: src/services/featureFlagService.ts and src/services/evaluationService.ts.
 * One thing a junior engineer would likely get wrong: Treating rollback like an arbitrary update and forgetting to verify the target version belongs to the current flag.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { rollbackFeatureFlag } from "@/services/featureFlagService";
import { invalidateFlagCaches } from "@/services/evaluationService";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ flagId: string }> },
) {
  return withUserRoute(request, "flags:publish", async () => {
    const { flagId } = await context.params;
    const flag = await rollbackFeatureFlag(flagId, await request.json());
    // ⚠️ SENIOR NOTE: Rollback without cache invalidation would leave stale in-memory decisions active after the operator thinks recovery is complete.
    invalidateFlagCaches(flag.key);
    return ok(flag);
  });
}
