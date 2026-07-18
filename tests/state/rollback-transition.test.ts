import { beforeEach, describe, expect, it, vi } from "vitest";

const getFeatureFlagById = vi.fn();
const rollbackFlag = vi.fn();

vi.mock("@/repositories/featureFlagRepository", () => ({
  listFeatureFlags: vi.fn(),
  createFlagWithInitialVersion: vi.fn(),
  createPublishedVersion: vi.fn(),
  findFlagsByKeys: vi.fn(),
  getFeatureFlagById,
  rollbackFlag,
  setKillSwitch: vi.fn(),
}));

describe("rollbackFeatureFlag", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects rollback to an unpublished version", async () => {
    // Why this test matters: rollback is an operational safety feature, and letting operators point at an unpublished version would make recovery depend on unreviewed config.
    getFeatureFlagById.mockResolvedValue({
      id: "flag_checkout",
      key: "checkout.one-click",
      versions: [
        {
          id: "version_draft",
          versionNumber: 3,
          isPublished: false,
        },
      ],
    });

    const { rollbackFeatureFlag } = await import("@/services/featureFlagService");

    await expect(
      rollbackFeatureFlag("flag_checkout", {
        targetVersionId: "version_draft",
      }),
    ).rejects.toThrow("Rollback target must be a published version of this flag");

    expect(rollbackFlag).not.toHaveBeenCalled();
  });
});
