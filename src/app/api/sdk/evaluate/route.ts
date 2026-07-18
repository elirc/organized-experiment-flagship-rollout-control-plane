/**
 * What this file does: Authenticates service callers and evaluates one flag request in real time.
 * What calls it: External services and the sample client in src/sdk/featureRolloutClient.ts.
 * What it calls: src/lib/http/route-context.ts, src/lib/validation/sdkSchemas.ts, and src/services/evaluationService.ts.
 * One thing a junior engineer would likely get wrong: Forgetting to scope service tokens by environment and accidentally letting staging credentials evaluate production flags.
 */
import { NextRequest } from "next/server";

import { ForbiddenError } from "@/lib/http/errors";
import { ok } from "@/lib/http/responses";
import { withServiceRoute } from "@/lib/http/route-context";
import { evaluationRequestSchema } from "@/lib/validation/sdkSchemas";
import { evaluateFlag } from "@/services/evaluationService";

export async function POST(request: NextRequest) {
  return withServiceRoute(request, async ({ serviceAccount }) => {
    const body = evaluationRequestSchema.parse(await request.json());

    // ⚠️ SENIOR NOTE: Environment scope is an isolation boundary, not just metadata, so it must be enforced before evaluation starts.
    if (!serviceAccount.allowedEnvironments.includes(body.environment)) {
      throw new ForbiddenError("Service account cannot evaluate this environment");
    }

    const result = await evaluateFlag({
      ...body,
      serviceAccount,
    });

    return ok(result);
  });
}
