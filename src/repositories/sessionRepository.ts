/**
 * What this file does: Owns writes for user sessions so login/logout logic can stay in the auth service.
 * What calls it: src/services/authService.ts.
 * What it calls: src/lib/db.ts.
 * One thing a junior engineer would likely get wrong: Deleting sessions by raw token instead of hashed token, which only works if you also stored the secret unsafely.
 */
import { prisma } from "@/lib/db";

export async function createSession(input: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}) {
  return prisma.session.create({
    data: input,
  });
}

export async function deleteSessionByTokenHash(tokenHash: string) {
  // ⚠️ SENIOR NOTE: Logout needs to tolerate already-missing sessions, which is why deleteMany is safer than delete here.
  return prisma.session.deleteMany({
    where: { tokenHash },
  });
}
