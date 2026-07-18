/**
 * What this file does: Returns the current authenticated user so the client shell can gate the admin UI.
 * What calls it: src/hooks/useSession.ts.
 * What it calls: src/lib/auth/session.ts and src/lib/http/responses.ts.
 * One thing a junior engineer would likely get wrong: Trusting cached user state in the browser instead of asking the server which session is actually active.
 */
import { NextRequest } from "next/server";

import { requireUserSession } from "@/lib/auth/session";
import { fail, ok } from "@/lib/http/responses";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUserSession(request);
    return ok(user);
  } catch (error) {
    return fail(error);
  }
}
