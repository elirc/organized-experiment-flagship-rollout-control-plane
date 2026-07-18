/**
 * What this file does: Encapsulates user lookups used by auth and admin flows.
 * What calls it: src/services/authService.ts.
 * What it calls: src/lib/db.ts.
 * One thing a junior engineer would likely get wrong: Querying for entire user records everywhere instead of exposing narrow repository methods with clear intent.
 */
import { prisma } from "@/lib/db";

export async function findUserByEmail(email: string) {
  // ⚠️ SENIOR NOTE: Auth lookups should stay narrow; selecting extra relations here would leak unnecessary data into the login path.
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
}
