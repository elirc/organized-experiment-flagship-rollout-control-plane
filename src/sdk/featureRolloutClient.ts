/**
 * What this file does: Shows how another Node/TypeScript service would call the rollout evaluator over REST.
 * What calls it: External services; this repo includes it as a reference integration point.
 * What it calls: The /api/sdk/evaluate endpoint exposed by the Next.js app.
 * One thing a junior engineer would likely get wrong: Re-implementing rollout logic in each service instead of delegating to one authoritative evaluator.
 */
export class FeatureRolloutClient {
  constructor(
    private readonly baseUrl: string,
    private readonly serviceToken: string,
  ) {}

  async evaluate(input: {
    flagKey: string;
    environment: "DEVELOPMENT" | "STAGING" | "PRODUCTION";
    subject: {
      key: string;
      attributes: Record<string, string | number | boolean | string[] | null>;
    };
  }) {
    const response = await fetch(`${this.baseUrl}/api/sdk/evaluate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.serviceToken}`,
      },
      body: JSON.stringify(input),
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error?.message ?? "Flag evaluation failed");
    }

    return payload.data as {
      flagKey: string;
      enabled: boolean;
      variant: string;
      reason: string;
      versionNumber: number | null;
      fromCache: boolean;
    };
  }
}
