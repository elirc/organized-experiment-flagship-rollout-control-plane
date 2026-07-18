/**
 * What this file does: Defines the login request contract before auth logic runs.
 * What calls it: src/app/api/auth/login/route.ts.
 * What it calls: Zod.
 * One thing a junior engineer would likely get wrong: Letting empty strings reach the auth service and then debugging "wrong password" responses that are actually malformed input.
 */
import { z } from "zod";

export const loginSchema = z.object({
  // ⚠️ SENIOR NOTE: Keeping auth input narrow reduces noise in auth service failures and avoids treating malformed payloads as credential problems.
  email: z.string().email(),
  password: z.string().min(8),
});

export type LoginInput = z.infer<typeof loginSchema>;
