/**
 * What this file does: Accepts login requests, validates credentials, creates the session, and sets the auth cookie.
 * What calls it: src/components/auth/LoginForm.tsx via src/hooks/useSession.ts.
 * What it calls: src/lib/validation/authSchemas.ts, src/services/authService.ts, and src/lib/http/responses.ts.
 * One thing a junior engineer would likely get wrong: Doing credential parsing and cookie creation inline without a service boundary, making auth harder to test and change.
 */
import { NextRequest, NextResponse } from "next/server";

import { sessionCookieName } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/authSchemas";
import { fail, ok } from "@/lib/http/responses";
import { loginUser } from "@/services/authService";

export async function POST(request: NextRequest) {
  try {
    const body = loginSchema.parse(await request.json());
    const result = await loginUser(body);
    const response = ok(result.user);

    // ⚠️ SENIOR NOTE: Cookie policy belongs at the auth boundary so every login flow gets the same session security defaults.
    response.cookies.set({
      name: sessionCookieName,
      value: result.sessionToken,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    return fail(error);
  }
}
