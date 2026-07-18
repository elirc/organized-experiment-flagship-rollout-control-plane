import { describe, expect, it } from "vitest";

import { segmentSchema } from "@/lib/validation/segmentSchemas";

describe("segmentSchema", () => {
  it("rejects an empty segment rule list", () => {
    // Why this test matters: a silently accepted empty segment would turn targeted rollout into global rollout if later code assumes "no rules" means match-all.
    expect(() =>
      segmentSchema.parse({
        name: "beta-testers",
        description: "Missing criteria",
        rules: [],
      }),
    ).toThrow();
  });
});
