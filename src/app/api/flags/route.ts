/**
 * What this file does: Lists feature flags for readers and creates new versioned flags for writers.
 * What calls it: src/hooks/useFeatureFlags.ts.
 * What it calls: src/lib/http/route-context.ts, src/services/featureFlagService.ts, and src/services/evaluationService.ts for cache invalidation.
 * One thing a junior engineer would likely get wrong: Mixing GET and POST auth rules together and accidentally letting viewers create flags.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { createFeatureFlag, listAllFeatureFlags } from "@/services/featureFlagService";
import { invalidateFlagCaches } from "@/services/evaluationService";

export async function GET(request: NextRequest) {
  return withUserRoute(request, "flags:read", async () => {
    const flags = await listAllFeatureFlags();
    return ok(flags);
  });
}

export async function POST(request: NextRequest) {
  return withUserRoute(request, "flags:write", async ({ user }) => {
    const body = await request.json();
    const flag = await createFeatureFlag(body, user.id);
    // ⚠️ SENIOR NOTE: Cache invalidation sits next to the write because publish/create paths are the moments that can make evaluators stale.
    invalidateFlagCaches(flag.key);
    return ok(flag, { status: 201 });
  });
}
