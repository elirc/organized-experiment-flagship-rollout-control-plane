/**
 * What this file does: Lists saved segments and creates new segment definitions.
 * What calls it: src/hooks/useSegments.ts.
 * What it calls: src/lib/http/route-context.ts and src/services/segmentService.ts.
 * One thing a junior engineer would likely get wrong: Letting the client invent segment schema conventions instead of validating here and storing one canonical shape.
 */
import { NextRequest } from "next/server";

import { ok } from "@/lib/http/responses";
import { withUserRoute } from "@/lib/http/route-context";
import { createSegmentDefinition, listAllSegments } from "@/services/segmentService";

export async function GET(request: NextRequest) {
  return withUserRoute(request, "segments:read", async () => {
    const segments = await listAllSegments();
    return ok(segments);
  });
}

export async function POST(request: NextRequest) {
  return withUserRoute(request, "segments:write", async () => {
    const segment = await createSegmentDefinition(await request.json());
    return ok(segment, { status: 201 });
  });
}
