/**
 * What this file does: Validates segment definitions so the evaluator can trust the rule shape stored in the database.
 * What calls it: src/services/segmentService.ts and src/services/evaluationService.ts.
 * What it calls: Zod.
 * One thing a junior engineer would likely get wrong: Treating arbitrary JSON as a segment rule, which turns runtime evaluation into a defensive-programming mess.
 */
import { z } from "zod";

export const segmentRuleSchema = z.object({
  attribute: z.string().min(1),
  operator: z.enum(["equals", "notEquals", "in", "contains", "gte", "lte"]),
  value: z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.string()).min(1),
  ]),
});

export const segmentSchema = z.object({
  name: z.string().min(3).max(80),
  description: z.string().max(280).optional(),
  // ⚠️ SENIOR NOTE: Requiring at least one rule prevents ambiguous "empty segment" semantics from creeping into evaluation later.
  rules: z.array(segmentRuleSchema).min(1),
});

export type SegmentRule = z.infer<typeof segmentRuleSchema>;
export type SegmentInput = z.infer<typeof segmentSchema>;
