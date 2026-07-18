/**
 * What this file does: Publishes a new immutable version for an existing flag and promotes it to active.
 * What calls it: src/hooks/useFeatureFlags.ts.
 * What it calls: src/services/featureFlagService.ts and src/services/evaluationService.ts.
 * One thing a junior engineer would likely get wrong: Mutating the active version directly instead of writing a new versioned config.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { publishFlagVersion } from "@/services/featureFlagService";
import { invalidateFlagCaches } from "@/services/evaluationService";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ flagId: string }> },
) {
  return withUserRoute(request, "flags:publish", async ({ user }) => {
    const { flagId } = await context.params;
    const flag = await publishFlagVersion(flagId, await request.json(), user.id);
    invalidateFlagCaches(flag.key);
    return ok(flag);
  });
}
