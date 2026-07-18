/**
 * What this file does: Wraps Next.js route handlers with auth, permission, and error handling so handlers stay focused on orchestration.
 * What calls it: Every API route in src/app/api/**/route.ts.
 * What it calls: src/lib/auth/session.ts, src/lib/auth/permissions.ts, and src/lib/http/responses.ts.
 * One thing a junior engineer would likely get wrong: Mixing permission checks and business logic in the same function until every route becomes a one-off snowflake.
 */
import { type NextRequest, type NextResponse } from "next/server";

import { type Permission, assertPermission } from "@/lib/auth/permissions";
import { requireServiceAccount, requireUserSession } from "@/lib/auth/session";
import { fail } from "@/lib/http/responses";

type UserRouteHandler = (ctx: {
  request: NextRequest;
  user: Awaited<ReturnType<typeof requireUserSession>>;
}) => Promise<NextResponse>;

type ServiceRouteHandler = (ctx: {
  request: NextRequest;
  serviceAccount: Awaited<ReturnType<typeof requireServiceAccount>>;
}) => Promise<NextResponse>;

export async function withUserRoute(
  request: NextRequest,
  permission: Permission,
  handler: UserRouteHandler,
) {
  try {
    const user = await requireUserSession(request);
    // ⚠️ SENIOR NOTE: Auth must happen before parsing or side effects so rejected requests stay cheap and cannot partially execute business logic.
    assertPermission(user.role, permission);

    return await handler({ request, user });
  } catch (error) {
    return fail(error);
  }
}

export async function withServiceRoute(request: NextRequest, handler: ServiceRouteHandler) {
  try {
    const serviceAccount = await requireServiceAccount(request);

    return await handler({ request, serviceAccount });
  } catch (error) {
    return fail(error);
  }
}

export async function withPublicRoute(handler: () => Promise<NextResponse>) {
  try {
    return await handler();
  } catch (error) {
    return fail(error);
  }
}
