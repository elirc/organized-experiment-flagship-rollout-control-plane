/**
 * What this file does: Manages service account creation and strips secret material from the regular read model.
 * What calls it: src/app/api/services/route.ts.
 * What it calls: src/lib/validation/serviceSchemas.ts, src/lib/auth/token.ts, and src/repositories/serviceAccountRepository.ts.
 * One thing a junior engineer would likely get wrong: Returning the plaintext token on every list call instead of only once at creation time.
 */
import { ConflictError } from "@/lib/http/errors";
import { generateOpaqueToken, hashToken } from "@/lib/auth/token";
import { createServiceAccountSchema } from "@/lib/validation/serviceSchemas";
import {
  createServiceAccount,
  listServiceAccounts,
} from "@/repositories/serviceAccountRepository";

export async function listAllServiceAccounts() {
  const services = await listServiceAccounts();

  return services.map((service) => ({
    ...service,
    allowedEnvironments: Array.isArray(service.allowedEnvironments)
      ? service.allowedEnvironments.map((value) => String(value))
      : [],
  }));
}

export async function provisionServiceAccount(input: unknown) {
  const parsed = createServiceAccountSchema.parse(input);
  const rawToken = generateOpaqueToken("svc");

  try {
    const serviceAccount = await createServiceAccount({
      ...parsed,
      tokenHash: hashToken(rawToken),
    });

    return {
      serviceAccount: {
        id: serviceAccount.id,
        name: serviceAccount.name,
        slug: serviceAccount.slug,
        isActive: serviceAccount.isActive,
        allowedEnvironments: Array.isArray(serviceAccount.allowedEnvironments)
          ? serviceAccount.allowedEnvironments.map((value) => String(value))
          : [],
        createdAt: serviceAccount.createdAt,
      },
      plaintextToken: rawToken,
    };
  } catch (error) {
    // ⚠️ SENIOR NOTE: Plaintext tokens should only exist in memory during creation; every subsequent read path must operate on hashed storage only.
    throw new ConflictError(
      error instanceof Error ? "Service account slug already exists" : "Unable to create service account",
    );
  }
}
