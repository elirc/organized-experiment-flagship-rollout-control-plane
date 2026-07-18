/**
 * What this file does: Owns segment creation and listing, with validation before persistence.
 * What calls it: src/app/api/segments/route.ts.
 * What it calls: src/lib/validation/segmentSchemas.ts and src/repositories/segmentRepository.ts.
 * One thing a junior engineer would likely get wrong: Trusting the client to send well-formed segment rules and storing inconsistent JSON that later crashes evaluation.
 */
import { ConflictError } from "@/lib/http/errors";
import { segmentSchema } from "@/lib/validation/segmentSchemas";
import { createSegment, listSegments } from "@/repositories/segmentRepository";

export async function listAllSegments() {
  return listSegments();
}

export async function createSegmentDefinition(input: unknown) {
  const parsed = segmentSchema.parse(input);

  try {
    return await createSegment(parsed);
  } catch (error) {
    // ⚠️ SENIOR NOTE: Segment name uniqueness matters because rollout rules reference segments by durable IDs, and duplicate names make operator workflows ambiguous.
    throw new ConflictError(
      error instanceof Error ? "Segment name already exists" : "Unable to create segment",
    );
  }
}
