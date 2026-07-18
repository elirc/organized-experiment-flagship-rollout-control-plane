import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireServiceAccount = vi.fn();
const evaluateFlag = vi.fn();

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth/session")>("@/lib/auth/session");
  return {
    ...actual,
    requireServiceAccount,
  };
});

vi.mock("@/services/evaluationService", async () => {
  const actual = await vi.importActual<typeof import("@/services/evaluationService")>("@/services/evaluationService");
  return {
    ...actual,
    evaluateFlag,
  };
});

describe("POST /api/sdk/evaluate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a service account evaluating an environment outside its scope", async () => {
    // Why this test matters: environment scoping is this app's main isolation boundary for service callers, and a missing check would let staging credentials inspect production release decisions.
    requireServiceAccount.mockResolvedValue({
      id: "svc_checkout",
      name: "Checkout API",
      slug: "checkout-api",
      isActive: true,
      allowedEnvironments: ["STAGING"],
    });

    const { POST } = await import("@/app/api/sdk/evaluate/route");
    const response = await POST(
      new NextRequest("http://localhost/api/sdk/evaluate", {
        method: "POST",
        body: JSON.stringify({
          flagKey: "checkout.one-click",
          environment: "PRODUCTION",
          subject: {
            key: "user_123",
            attributes: { beta: true },
          },
        }),
      }),
    );

    expect(response.status).toBe(403);
    expect(evaluateFlag).not.toHaveBeenCalled();
  });
});
