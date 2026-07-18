/**
 * What this file does: Owns persistence for saved audience segments.
 * What calls it: src/services/segmentService.ts and src/services/evaluationService.ts.
 * What it calls: src/lib/db.ts.
 * One thing a junior engineer would likely get wrong: Reaching into Prisma directly from the evaluator and coupling runtime decision code to persistence details.
 */
import { prisma } from "@/lib/db";

export async function listSegments() {
  // ⚠️ SENIOR NOTE: Segment reads stay small because rollout evaluation may need them in hot paths through related rule includes.
  return prisma.segment.findMany({
    orderBy: { name: "asc" },
  });
}

export async function createSegment(input: {
  name: string;
  description?: string;
  rules: unknown;
}) {
  return prisma.segment.create({
    data: input,
  });
}
