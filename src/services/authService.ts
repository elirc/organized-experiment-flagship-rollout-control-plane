/**
 * What this file does: Handles login, logout, and session issuance for human users.
 * What calls it: src/app/api/auth/login/route.ts and src/app/api/auth/logout/route.ts.
 * What it calls: User/session repositories plus password and token helpers.
 * One thing a junior engineer would likely get wrong: Returning different failure messages for "email not found" vs "password wrong" and accidentally creating an account enumeration leak.
 */
import { addDays } from "@/services/dateService";
import { createSession, deleteSessionByTokenHash } from "@/repositories/sessionRepository";
import { findUserByEmail } from "@/repositories/userRepository";
import { verifyPassword } from "@/lib/auth/password";
import { hashToken, generateOpaqueToken } from "@/lib/auth/token";
import { UnauthorizedError } from "@/lib/http/errors";

export async function loginUser(input: { email: string; password: string }) {
  const user = await findUserByEmail(input.email);

  // ⚠️ SENIOR NOTE: This shared failure path prevents account enumeration by not revealing whether the email or password was wrong.
  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const rawToken = generateOpaqueToken("sess");
  await createSession({
    userId: user.id,
    tokenHash: hashToken(rawToken),
    expiresAt: addDays(new Date(), 7),
  });

  return {
    sessionToken: rawToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

export async function logoutUser(rawToken?: string) {
  if (!rawToken) {
    return;
  }

  await deleteSessionByTokenHash(hashToken(rawToken));
}
