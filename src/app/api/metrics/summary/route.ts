/**
 * What this file does: Returns the dashboard summary view of flag exposure metrics.
 * What calls it: src/hooks/useDashboardMetrics.ts.
 * What it calls: src/lib/http/route-context.ts and src/services/exposureMetricService.ts.
 * One thing a junior engineer would likely get wrong: Querying metrics directly from the client and bypassing the same permission model used everywhere else.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { getDashboardMetrics } from "@/services/exposureMetricService";

export async function GET(request: NextRequest) {
  return withUserRoute(request, "metrics:read", async () => {
    const metrics = await getDashboardMetrics();
    return ok(metrics);
  });
}
