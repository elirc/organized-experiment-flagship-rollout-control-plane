/**
 * What this file does: Deletes the active session and clears the browser cookie.
 * What calls it: src/components/app/AppShell.tsx and src/hooks/useSession.ts.
 * What it calls: src/services/authService.ts and src/lib/auth/session.ts.
 * One thing a junior engineer would likely get wrong: Clearing the cookie client-side only and forgetting to invalidate the server-side session row.
 */
import { NextRequest } from "next/server";

import { sessionCookieName } from "@/lib/auth/session";
import { ok, fail } from "@/lib/http/responses";
import { logoutUser } from "@/services/authService";

export async function POST(request: NextRequest) {
  try {
    const rawToken = request.cookies.get(sessionCookieName)?.value;
    await logoutUser(rawToken);

    const response = ok({ success: true });
    response.cookies.set({
      name: sessionCookieName,
      value: "",
      path: "/",
      expires: new Date(0),
    });

    return response;
  } catch (error) {
    return fail(error);
  }
}
