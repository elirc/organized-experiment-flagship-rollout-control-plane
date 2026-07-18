/**
 * What this file does: Generates opaque secrets and hashes them before storage so sessions and service tokens are not stored in plaintext.
 * What calls it: src/services/authService.ts and src/services/serviceAccountService.ts.
 * What it calls: Node's crypto module and src/lib/env.ts for the HMAC secret.
 * One thing a junior engineer would likely get wrong: Saving the raw token in the database, which turns a read-only DB leak into full auth compromise.
 */
import crypto from "node:crypto";

import { env } from "@/lib/env";

export function generateOpaqueToken(prefix: string) {
  return `${prefix}_${crypto.randomBytes(24).toString("hex")}`;
}

export function hashToken(token: string) {
  // ⚠️ SENIOR NOTE: HMAC keeps the stored hash deterministic for lookup without exposing raw bearer tokens in the database.
  return crypto.createHmac("sha256", env.SESSION_SECRET).update(token).digest("hex");
}
