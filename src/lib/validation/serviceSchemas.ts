/**
 * What this file does: Validates service account creation so external callers get scoped credentials instead of ad hoc secrets.
 * What calls it: src/services/serviceAccountService.ts and src/app/api/services/route.ts.
 * What it calls: Zod and Prisma environment enums.
 * One thing a junior engineer would likely get wrong: Forgetting to scope service accounts to environments, which makes it easy to evaluate production flags from a staging client.
 */
import { Environment } from "@prisma/client";
import { z } from "zod";

export const createServiceAccountSchema = z.object({
  name: z.string().min(3).max(80),
  slug: z
    .string()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  // ⚠️ SENIOR NOTE: Environment scope is this app's machine-caller isolation boundary, so empty or implicit scope would be unsafe.
  allowedEnvironments: z.array(z.nativeEnum(Environment)).min(1),
});

export type CreateServiceAccountInput = z.infer<typeof createServiceAccountSchema>;
