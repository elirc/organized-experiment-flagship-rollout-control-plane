/**
 * What this file does: Returns flag details and handles kill-switch toggles for a single flag.
 * What calls it: src/hooks/useFeatureFlags.ts.
 * What it calls: src/lib/http/route-context.ts and src/services/featureFlagService.ts.
 * One thing a junior engineer would likely get wrong: Exposing kill-switch writes on the same permission level as read-only access.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { getFeatureFlagDetails, setFlagKillSwitch } from "@/services/featureFlagService";
import { invalidateFlagCaches } from "@/services/evaluationService";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ flagId: string }> },
) {
  return withUserRoute(request, "flags:read", async () => {
    const { flagId } = await context.params;
    const flag = await getFeatureFlagDetails(flagId);
    return ok(flag);
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ flagId: string }> },
) {
  return withUserRoute(request, "flags:publish", async () => {
    const { flagId } = await context.params;
    const flag = await setFlagKillSwitch(flagId, await request.json());
    invalidateFlagCaches(flag.key);
    return ok(flag);
  });
}
