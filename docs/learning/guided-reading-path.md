# Guided Reading Path

## Step 1 — src/app/api/sdk/evaluate/route.ts
**Why read this:** It is the narrowest entry point into the runtime rollout engine.
**What to look for:** Service auth, environment scoping, and how little logic is left in the route.
**What to trace:** Called by external services and `src/sdk/featureRolloutClient.ts`; calls `src/lib/http/route-context.ts`, `src/lib/validation/sdkSchemas.ts`, and `src/services/evaluationService.ts`.
**What a junior would likely miss:** The environment check is a data isolation boundary, not just a convenience validation.

## Step 2 — src/lib/http/route-context.ts
**Why read this:** It shows how the codebase centralizes auth and error handling.
**What to look for:** `withUserRoute()` vs `withServiceRoute()` and where the HTTP concern stops.
**What to trace:** Called by every route in `src/app/api/**/route.ts`; calls `src/lib/auth/session.ts`, `src/lib/auth/permissions.ts`, and `src/lib/http/responses.ts`.
**What a junior would likely miss:** If this wrapper grows business logic, every route becomes harder to reason about.

## Step 3 — src/lib/auth/session.ts
**Why read this:** It defines what the server is willing to trust about callers.
**What to look for:** Cookie hashing, bearer token hashing, and the separate user/service identity shapes.
**What to trace:** Called by `src/lib/http/route-context.ts`; calls `src/lib/db.ts` and `src/lib/auth/token.ts`.
**What a junior would likely miss:** Auth bugs here apply to the whole app, not just one screen.

## Step 4 — src/lib/auth/permissions.ts
**Why read this:** It is the single source of truth for human RBAC.
**What to look for:** The permission matrix and how routes ask for permissions by name instead of by role.
**What to trace:** Called by `src/lib/http/route-context.ts`; no downstream project calls.
**What a junior would likely miss:** Permission names age better than sprinkling hard-coded role checks across routes.

## Step 5 — src/services/evaluationService.ts
**Why read this:** This is the core runtime decision engine.
**What to look for:** Snapshot caching, dependency recursion, segment matching, deterministic bucketing, and exposure recording.
**What to trace:** Called by `src/app/api/sdk/evaluate/route.ts`; calls `src/repositories/featureFlagRepository.ts`, `src/lib/flags/bucketing.ts`, `src/lib/flags/segments.ts`, and `src/services/exposureMetricService.ts`.
**What a junior would likely miss:** Dependency handling belongs here because every caller must get the same answer.

## Step 6 — src/repositories/featureFlagRepository.ts
**Why read this:** It shows the database shape required by the evaluator and admin flows.
**What to look for:** The `activeVersion` include tree and the transactional write helpers.
**What to trace:** Called by `src/services/featureFlagService.ts` and `src/services/evaluationService.ts`; calls `src/lib/db.ts`.
**What a junior would likely miss:** Read shape matters; careless includes here turn into N+1s and stale data bugs fast.

## Step 7 — src/services/featureFlagService.ts
**Why read this:** It owns publish, rollback, kill switch, and dependency resolution rules.
**What to look for:** `createFeatureFlag()`, `publishFlagVersion()`, `rollbackFeatureFlag()`, and the checksum/versioning decisions.
**What to trace:** Called by `src/app/api/flags/**/route.ts`; calls `src/lib/validation/featureFlagSchemas.ts`, `src/repositories/featureFlagRepository.ts`, and `src/lib/db.ts`.
**What a junior would likely miss:** Rollback safety is a business rule, not a UI affordance.

## Step 8 — src/lib/validation/featureFlagSchemas.ts
**Why read this:** It defines the write contract for the most important domain object.
**What to look for:** Rollout rule percentage limits, dependency shape, and rollback input shape.
**What to trace:** Called by `src/services/featureFlagService.ts`; no project-local downstream calls.
**What a junior would likely miss:** Schema constraints are part of system design, not just form validation.

## Step 9 — src/repositories/exposureMetricRepository.ts
**Why read this:** It demonstrates aggregate metrics writes instead of event-log sprawl.
**What to look for:** The upsert key shape and summary query used by the dashboard.
**What to trace:** Called by `src/services/exposureMetricService.ts`; calls `src/lib/db.ts`.
**What a junior would likely miss:** Metrics storage design is an operational decision, not just analytics garnish.

## Step 10 — src/components/flags/FlagConsole.tsx
**Why read this:** It shows how the admin UI stays thin while still supporting complex operations.
**What to look for:** React Query mutations, JSON-based authoring surface, and rollback/publish controls.
**What to trace:** Called by `src/app/flags/page.tsx`; calls `src/hooks/useFeatureFlags.ts`, `src/hooks/useSegments.ts`, and `src/hooks/useSession.ts`.
**What a junior would likely miss:** The component should not enforce rollout policy; it should only collect and send intent.

## Step 11 — src/hooks/useFeatureFlags.ts
**Why read this:** It is the client boundary between React components and the flag REST API.
**What to look for:** Query keys, mutation invalidation, and endpoint ownership.
**What to trace:** Called by `src/components/flags/FlagConsole.tsx`; calls `src/lib/client/apiClient.ts`.
**What a junior would likely miss:** Cache invalidation is part of data correctness, not just a UI optimization.

## Step 12 — prisma/schema.prisma
**Why read this:** It makes the versioned flag model concrete.
**What to look for:** `FeatureFlag.activeVersionId`, `FlagVersion`, `RolloutRule`, `FlagDependency`, and `ExposureMetric`.
**What to trace:** Used by every repository through Prisma Client.
**What a junior would likely miss:** The schema tells you which invariants the database can help enforce and which ones must stay in service code.
