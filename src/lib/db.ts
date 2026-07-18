/**
 * What this file does: Owns the Prisma client singleton so repositories and auth helpers share one database handle.
 * What calls it: Repository modules like src/repositories/featureFlagRepository.ts and auth helpers like src/lib/auth/session.ts.
 * What it calls: PrismaClient from @prisma/client.
 * One thing a junior engineer would likely get wrong: Instantiating PrismaClient inside many request handlers and leaking connections in development.
 */
import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  global.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

// ⚠️ SENIOR NOTE: Reusing one Prisma client in development avoids exhausting DB connections during hot reload.
if (process.env.NODE_ENV !== "production") {
  global.__prisma = prisma;
}
