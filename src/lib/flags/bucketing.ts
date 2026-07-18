/**
 * What this file does: Produces deterministic 0-99 rollout buckets from a stable subject identifier and flag key.
 * What calls it: src/services/evaluationService.ts.
 * What it calls: Node's crypto module.
 * One thing a junior engineer would likely get wrong: Using Math.random(), which changes the user's result on every request and breaks percentage rollout semantics.
 */
import crypto from "node:crypto";

export function computeRolloutBucket(flagKey: string, subjectKey: string) {
  const digest = crypto.createHash("sha256").update(`${flagKey}:${subjectKey}`).digest("hex");
  const firstBytes = digest.slice(0, 8);

  // ⚠️ SENIOR NOTE: Stable bucketing is the whole contract of percentage rollout; changing this formula reshuffles production users.
  return Number.parseInt(firstBytes, 16) % 100;
}
