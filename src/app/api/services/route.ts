/**
 * What this file does: Lists existing service accounts and provisions new SDK credentials.
 * What calls it: src/hooks/useServiceAccounts.ts.
 * What it calls: src/lib/http/route-context.ts and src/services/serviceAccountService.ts.
 * One thing a junior engineer would likely get wrong: Using the same auth path for human admins and service callers even though the blast radius and credential lifecycle are different.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { listAllServiceAccounts, provisionServiceAccount } from "@/services/serviceAccountService";

export async function GET(request: NextRequest) {
  return withUserRoute(request, "services:read", async () => {
    const services = await listAllServiceAccounts();
    return ok(services);
  });
}

export async function POST(request: NextRequest) {
  return withUserRoute(request, "services:write", async () => {
    // ⚠️ SENIOR NOTE: Service credential creation is admin-only because it expands machine access beyond what UI-only permissions can constrain.
    const result = await provisionServiceAccount(await request.json());
    return ok(result, { status: 201 });
  });
}
