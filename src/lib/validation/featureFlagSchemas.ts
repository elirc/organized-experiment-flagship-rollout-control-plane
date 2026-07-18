/**
 * What this file does: Validates admin writes for feature flags, versions, rollout rules, and rollback actions.
 * What calls it: src/services/featureFlagService.ts and flag API routes.
 * What it calls: Zod and Prisma environment enums.
 * One thing a junior engineer would likely get wrong: Accepting rollout percentages above 100 or duplicate priorities, then wondering why the evaluator behaves unpredictably.
 */
import { Environment } from "@prisma/client";
import { z } from "zod";

const environmentSchema = z.nativeEnum(Environment);

export const dependencySchema = z.object({
  requiredFlagKey: z.string().min(2).max(120),
  requiredVariant: z.string().min(1).max(40).optional(),
});

export const rolloutRuleSchema = z.object({
  environment: environmentSchema,
  priority: z.number().int().min(1).max(100),
  // ⚠️ SENIOR NOTE: Percentage bounds are a hard safety rail; accepting >100 here would create impossible-to-explain runtime behavior.
  percentage: z.number().int().min(0).max(100),
  variant: z.string().min(1).max(40),
  enabled: z.boolean().default(true),
  payload: z.record(z.any()).optional(),
  segmentId: z.string().cuid().optional(),
});

export const createFlagSchema = z.object({
  key: z
    .string()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9._-]+$/),
  name: z.string().min(3).max(120),
  description: z.string().max(300).optional(),
  changelog: z.string().max(300).optional(),
  rolloutRules: z.array(rolloutRuleSchema).min(1),
  dependencies: z.array(dependencySchema).default([]),
  publishImmediately: z.boolean().default(true),
});

export const publishVersionSchema = z.object({
  changelog: z.string().max(300).optional(),
  rolloutRules: z.array(rolloutRuleSchema).min(1),
  dependencies: z.array(dependencySchema).default([]),
});

export const toggleKillSwitchSchema = z.object({
  isKillSwitched: z.boolean(),
});

export const rollbackSchema = z.object({
  targetVersionId: z.string().cuid(),
});

export type CreateFlagInput = z.infer<typeof createFlagSchema>;
export type PublishVersionInput = z.infer<typeof publishVersionSchema>;
