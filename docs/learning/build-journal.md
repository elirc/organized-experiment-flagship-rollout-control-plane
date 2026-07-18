# Build Journal

## Stage 1 — Project summary and architectural shape
Built the app as a control plane plus service-facing evaluator, not as a UI-only feature flag demo. Chose a service/repository split so request handlers in `src/app/api/**/route.ts` stay thin and the runtime engine in `src/services/evaluationService.ts` stays reusable.

## Stage 2 — Stack decision
Kept the requested default stack: Next.js, React, TypeScript, PostgreSQL, Prisma, Tailwind, Zod, React Query, REST. REST won over tRPC because `src/app/api/sdk/evaluate/route.ts` and `src/sdk/featureRolloutClient.ts` need a stable cross-service contract.

## Stage 3 — Domain model and schema
Created `prisma/schema.prisma` with `FeatureFlag`, `FlagVersion`, `RolloutRule`, `FlagDependency`, `Segment`, `ServiceAccount`, `Session`, and `ExposureMetric`. Chose immutable versions plus `FeatureFlag.activeVersionId` so rollback is a pointer move, not a destructive edit.

## Stage 4 — Auth and permission boundaries
Added human auth in `src/services/authService.ts`, request identity in `src/lib/auth/session.ts`, and centralized RBAC in `src/lib/auth/permissions.ts`. Separated user sessions from service bearer tokens because the security model and lifecycle differ.

## Stage 5 — Runtime evaluator and metrics
Built `src/services/evaluationService.ts` with deterministic bucketing, dependency recursion, segment evaluation, kill switches, and caching. Chose aggregate metrics in `src/repositories/exposureMetricRepository.ts` instead of raw event rows so the dashboard remains cheap to read.

## Stage 6 — Admin UI and service SDK
Built the control plane pages in `src/app/**/page.tsx` and the main UI surfaces in `src/components/**`. Added `src/sdk/featureRolloutClient.ts` to make the multi-service integration story explicit instead of implied.

## Stage 7 — Tests and learning docs
Added four targeted tests under `tests/**` and wrote architecture/learning docs under `docs/**`. Kept the docs flow-oriented so the codebase can be studied from request entry to repository write.

## Major Decisions

### Decision: Flag versioning model
Why it matters: rollback speed and auditability depend on whether old configs still exist intact.
Options considered:
1. Overwrite one mutable flag config. Simple writes, weak rollback, weak auditability.
2. Immutable `FlagVersion` rows plus `FeatureFlag.activeVersionId`. Slightly more query complexity, strong rollback, strong auditability.
3. Event sourcing only. Best historical fidelity, highest implementation and reading cost.
Choice: option 2.
Why this choice won: `src/services/featureFlagService.ts` and `src/repositories/featureFlagRepository.ts` can implement publish/rollback cleanly without adding event-store complexity.
What junior/mid/senior engineers notice differently:
- Junior: sees an extra table and more joins.
- Mid: notices rollback and deployment recovery become simpler.
- Senior: notices operator safety and “what config was live?” questions are answered directly.

### Decision: API style
Why it matters: the evaluator is consumed by both the web app and external services.
Options considered:
1. tRPC only. Great internal DX, weak external integration story.
2. REST routes. Slightly more boilerplate, strong cross-service boundary.
3. GraphQL. Flexible reads, too much surface area for this control plane.
Choice: option 2.
Why this choice won: `src/app/api/sdk/evaluate/route.ts` and `src/sdk/featureRolloutClient.ts` become the stable machine-to-machine contract.
What junior/mid/senior engineers notice differently:
- Junior: sees more files.
- Mid: notices the same API can serve React and non-React callers.
- Senior: notices boundary durability and lower coupling.

### Decision: Metrics storage model
Why it matters: evaluation can be hot-path traffic, so metrics storage can become a cost center quickly.
Options considered:
1. Write one row per evaluation event. Rich analytics, expensive writes and reads.
2. Upsert daily aggregate counters. Cheaper operator dashboard, weaker raw event replay.
3. Push to a separate analytics pipeline. Strong scale story, too much infrastructure for this project.
Choice: option 2.
Why this choice won: `src/repositories/exposureMetricRepository.ts` supports the product requirement without dragging in queueing infrastructure.
What junior/mid/senior engineers notice differently:
- Junior: may prefer “save every event”.
- Mid: notices the dashboard needs aggregates, not raw logs.
- Senior: notices hot-path write cost and future observability tradeoffs.

## PR Slices

### Slice 1 — Schema, auth, and route foundations
Purpose in one sentence: establish the database model, request identity, and centralized permission enforcement.
Novel-logic files:
- `prisma/schema.prisma`
- `src/lib/auth/session.ts`
- `src/lib/auth/permissions.ts`
- `src/lib/http/route-context.ts`
- `src/services/authService.ts`
Reviewer focus:
- `prisma/schema.prisma`: verify `FeatureFlag.activeVersionId` and the `FlagVersion` relationship design.
- `src/lib/auth/session.ts`: verify token hashing and session expiry checks.
- `src/lib/http/route-context.ts`: verify auth and permission checks run before handlers.
Junior reviewer blind spot: approving client-visible role gating without checking the server route wrapper.

### Slice 2 — Flag management domain
Purpose in one sentence: add versioned flag writes, rollout rules, dependencies, kill switches, and rollback.
Novel-logic files:
- `src/services/featureFlagService.ts`
- `src/repositories/featureFlagRepository.ts`
- `src/lib/validation/featureFlagSchemas.ts`
- `src/app/api/flags/route.ts`
- `src/app/api/flags/[flagId]/publish/route.ts`
- `src/app/api/flags/[flagId]/rollback/route.ts`
Reviewer focus:
- `src/services/featureFlagService.ts`: verify version ownership and published-only rollback checks.
- `src/repositories/featureFlagRepository.ts`: verify transactional writes create a complete version graph.
- `src/lib/validation/featureFlagSchemas.ts`: verify percentages and environments are constrained.
Junior reviewer blind spot: approving rollback logic that does not verify the target version belongs to the same flag.

### Slice 3 — Runtime evaluator and metrics
Purpose in one sentence: add the service-facing evaluation engine plus aggregate exposure tracking.
Novel-logic files:
- `src/services/evaluationService.ts`
- `src/repositories/exposureMetricRepository.ts`
- `src/services/exposureMetricService.ts`
- `src/app/api/sdk/evaluate/route.ts`
- `src/sdk/featureRolloutClient.ts`
Reviewer focus:
- `src/services/evaluationService.ts`: verify dependency recursion, cache invalidation assumptions, and deterministic bucketing.
- `src/app/api/sdk/evaluate/route.ts`: verify environment scoping is enforced before evaluation.
- `src/repositories/exposureMetricRepository.ts`: verify the aggregate key matches the product’s reporting needs.
Junior reviewer blind spot: approving a cache without asking how publish/rollback invalidates it.

### Slice 4 — Segments, service accounts, and admin UX
Purpose in one sentence: give operators a control plane for authoring segments, provisioning SDK credentials, and driving flag changes.
Novel-logic files:
- `src/components/flags/FlagConsole.tsx`
- `src/components/segments/SegmentConsole.tsx`
- `src/components/services/ServiceConsole.tsx`
- `src/hooks/useFeatureFlags.ts`
- `src/hooks/useSegments.ts`
- `src/hooks/useServiceAccounts.ts`
Reviewer focus:
- `src/components/flags/FlagConsole.tsx`: verify the UI stays thin and does not recreate backend business rules.
- `src/hooks/useFeatureFlags.ts`: verify query invalidation after writes.
- `src/components/services/ServiceConsole.tsx`: verify plaintext tokens are only shown on create, not on list.
Junior reviewer blind spot: approving client-side role gating without checking that the API still enforces it.

### Slice 5 — Tests and learning artifacts
Purpose in one sentence: capture the most failure-prone behavior in tests and make the codebase teachable to a growing engineer.
Novel-logic files:
- `tests/auth/service-account-route.auth.test.ts`
- `tests/state/rollback-transition.test.ts`
- `tests/isolation/sdk-environment-scope.test.ts`
- `tests/validation/segment-schema.test.ts`
- `docs/architecture/request-lifecycle.md`
- `docs/learning/flow-traces.md`
Reviewer focus:
- `tests/auth/service-account-route.auth.test.ts`: verify the route-level permission path is what is being exercised.
- `tests/state/rollback-transition.test.ts`: verify the invalid transition is blocked before repository writes.
- `docs/learning/flow-traces.md`: verify the traces match the implemented files and function names.
Junior reviewer blind spot: approving “happy-path only” tests that never exercise the dangerous rejection branches.
