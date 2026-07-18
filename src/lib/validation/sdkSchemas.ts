/**
 * What this file does: Validates the service-facing evaluation payload at the API edge.
 * What calls it: src/app/api/sdk/evaluate/route.ts.
 * What it calls: Zod and Prisma environment enums.
 * One thing a junior engineer would likely get wrong: Making the subject identifier optional, which breaks deterministic percentage rollout and caching.
 */
import { Environment } from "@prisma/client";
import { z } from "zod";

export const evaluationRequestSchema = z.object({
  flagKey: z.string().min(2).max(120),
  environment: z.nativeEnum(Environment),
  subject: z.object({
    // ⚠️ SENIOR NOTE: A stable subject key is required for deterministic rollout and cache correctness.
    key: z.string().min(1).max(180),
    attributes: z.record(
      z.union([
        z.string(),
        z.number(),
        z.boolean(),
        z.array(z.string()),
        z.null(),
      ]),
    ),
  }),
});

export type EvaluationRequest = z.infer<typeof evaluationRequestSchema>;
