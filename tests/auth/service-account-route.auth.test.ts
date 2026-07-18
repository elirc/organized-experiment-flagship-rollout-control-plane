import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUserSession = vi.fn();

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth/session")>("@/lib/auth/session");
  return {
    ...actual,
    requireUserSession,
  };
});

describe("POST /api/services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a viewer trying to provision a service account", async () => {
    // Why this test matters: service credentials unlock cross-service evaluation, so a loose write permission here becomes a platform-wide blast-radius bug.
    requireUserSession.mockResolvedValue({
      id: "user_viewer",
      email: "viewer@flagship.dev",
      name: "Viewer User",
      role: "VIEWER",
    });

    const { POST } = await import("@/app/api/services/route");
    const response = await POST(
      new NextRequest("http://localhost/api/services", {
        method: "POST",
        body: JSON.stringify({
          name: "Checkout API",
          slug: "checkout-api",
          allowedEnvironments: ["STAGING"],
        }),
      }),
    );

    expect(response.status).toBe(403);
  });
});
