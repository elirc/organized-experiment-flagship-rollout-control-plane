# Load-Bearing Files

## src/services/evaluationService.ts
- What it does: Evaluates active flag versions, enforces dependency graphs, applies rollout rules, caches decisions, and records exposures.
- What calls it: `src/app/api/sdk/evaluate/route.ts`
- What it calls: `src/repositories/featureFlagRepository.ts`, `src/lib/flags/bucketing.ts`, `src/lib/flags/segments.ts`, `src/services/exposureMetricService.ts`
- What would break or become insecure if this file were wrong: Services would receive inconsistent rollout decisions, dependencies could be skipped, and kill switches might fail to disable behavior.
- What a junior engineer would likely miswrite here: Using random rollout selection instead of deterministic hashing.

## src/services/featureFlagService.ts
- What it does: Owns creation, publish, rollback, and kill switch transitions.
- What calls it: `src/app/api/flags/route.ts`, `src/app/api/flags/[flagId]/publish/route.ts`, `src/app/api/flags/[flagId]/rollback/route.ts`, `src/app/api/flags/[flagId]/route.ts`
- What it calls: `src/lib/validation/featureFlagSchemas.ts`, `src/repositories/featureFlagRepository.ts`, `src/lib/db.ts`
- What would break or become insecure if this file were wrong: Operators could point a flag at the wrong version or publish invalid rule sets.
- What a junior engineer would likely miswrite here: Editing the active version in place instead of creating immutable versions.

## src/lib/http/route-context.ts
- What it does: Standardizes auth, permission checks, and error handling for routes.
- What calls it: Every protected route in `src/app/api/**/route.ts`
- What it calls: `src/lib/auth/session.ts`, `src/lib/auth/permissions.ts`, `src/lib/http/responses.ts`
- What would break or become insecure if this file were wrong: Routes could silently skip auth or return inconsistent failure responses.
- What a junior engineer would likely miswrite here: Adding route-specific branching until the wrapper stops being reusable.

## src/lib/auth/session.ts
- What it does: Resolves human sessions and service bearer tokens.
- What calls it: `src/lib/http/route-context.ts`, `src/app/api/auth/session/route.ts`
- What it calls: `src/lib/db.ts`, `src/lib/auth/token.ts`
- What would break or become insecure if this file were wrong: Expired sessions or revoked service tokens could remain usable.
- What a junior engineer would likely miswrite here: Trusting client-provided identity fields instead of resolving from a secret.

## src/repositories/featureFlagRepository.ts
- What it does: Shapes the main flag/version/rule/dependency reads and transactional writes.
- What calls it: `src/services/featureFlagService.ts`, `src/services/evaluationService.ts`
- What it calls: `src/lib/db.ts`
- What would break or become insecure if this file were wrong: The evaluator could read incomplete flag graphs or the admin flow could create partially written versions.
- What a junior engineer would likely miswrite here: Fetching related records one query at a time and creating N+1 behavior.

## src/lib/validation/featureFlagSchemas.ts
- What it does: Defines the accepted shapes for create/publish/rollback/kill-switch operations.
- What calls it: `src/services/featureFlagService.ts`
- What it calls: Zod and Prisma enums
- What would break or become insecure if this file were wrong: Invalid percentages, bad dependency shapes, or malformed rollback requests could reach business logic.
- What a junior engineer would likely miswrite here: Leaving key fields unbounded or accepting invalid environment values.

## src/repositories/exposureMetricRepository.ts
- What it does: Stores aggregate metric counters and serves dashboard summaries.
- What calls it: `src/services/exposureMetricService.ts`
- What it calls: `src/lib/db.ts`
- What would break or become insecure if this file were wrong: Dashboard counts would drift, and exposure traffic could become too expensive to record.
- What a junior engineer would likely miswrite here: Recording raw events when the UI needs low-cost aggregates.

## src/components/flags/FlagConsole.tsx
- What it does: Lets operators author rollout rules, publish new versions, and trigger rollback/kill-switch actions.
- What calls it: `src/app/flags/page.tsx`
- What it calls: `src/hooks/useFeatureFlags.ts`, `src/hooks/useSegments.ts`, `src/hooks/useSession.ts`
- What would break or become insecure if this file were wrong: Operators could send malformed intent or misunderstand which version is active.
- What a junior engineer would likely miswrite here: Duplicating backend business rules in the component.
