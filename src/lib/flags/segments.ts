/**
 * What this file does: Evaluates saved segment rules against a request context so rollout rules can target meaningful audiences.
 * What calls it: src/services/evaluationService.ts.
 * What it calls: Segment rule types from src/lib/validation/segmentSchemas.ts.
 * One thing a junior engineer would likely get wrong: Silently treating missing attributes as a match, which would overexpose flagged behavior to the wrong users.
 */
import { type SegmentRule } from "@/lib/validation/segmentSchemas";

export type EvaluationAttributes = Record<string, string | number | boolean | string[] | null | undefined>;

export function matchesSegment(rules: SegmentRule[], attributes: EvaluationAttributes) {
  return rules.every((rule) => {
    const actual = attributes[rule.attribute];

    // ⚠️ SENIOR NOTE: Defaulting missing attributes to "match" would silently widen exposure, so unmatched or mistyped inputs should fail closed.
    switch (rule.operator) {
      case "equals":
        return actual === rule.value;
      case "notEquals":
        return actual !== rule.value;
      case "in":
        return Array.isArray(rule.value) && rule.value.includes(String(actual));
      case "contains":
        return Array.isArray(actual) && actual.includes(String(rule.value));
      case "gte":
        return typeof actual === "number" && actual >= Number(rule.value);
      case "lte":
        return typeof actual === "number" && actual <= Number(rule.value);
      default:
        return false;
    }
  });
}
