/**
 * What this file does: Persists service account credentials and read models for the admin UI.
 * What calls it: src/services/serviceAccountService.ts.
 * What it calls: src/lib/db.ts.
 * One thing a junior engineer would likely get wrong: Returning token hashes to the UI, which leaks a sensitive implementation detail and tempts misuse.
 */
import { prisma } from "@/lib/db";

export async function listServiceAccounts() {
  // ⚠️ SENIOR NOTE: The select list intentionally excludes tokenHash so the admin read model cannot accidentally leak secrets.
  return prisma.serviceAccount.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
      allowedEnvironments: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function createServiceAccount(input: {
  name: string;
  slug: string;
  tokenHash: string;
  allowedEnvironments: unknown;
}) {
  return prisma.serviceAccount.create({
    data: input,
  });
}
