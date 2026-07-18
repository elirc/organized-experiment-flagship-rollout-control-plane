/**
 * What this file does: Hashes and verifies user passwords with scrypt so login logic stays out of route handlers.
 * What calls it: src/services/authService.ts and prisma/seed.ts.
 * What it calls: Node's crypto module.
 * One thing a junior engineer would likely get wrong: Comparing unhashed passwords directly or using a fast hash like SHA-256 for credential storage.
 */
import crypto from "node:crypto";

const SCRYPT_COST = 64;

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_COST).toString("hex");

  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, expected] = storedHash.split(":");

  if (!salt || !expected) {
    return false;
  }

  const actual = crypto.scryptSync(password, salt, SCRYPT_COST).toString("hex");

  // ⚠️ SENIOR NOTE: Timing-safe comparison matters even for internal tools because auth endpoints tend to get reused and exposed over time.
  return crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}
