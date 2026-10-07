# Concepts Demonstrated

## Service layer
Where to look: `src/services/featureFlagService.ts` — `createFeatureFlag()`, `publishFlagVersion()`, and `rollbackFeatureFlag()` own the business rules instead of route handlers.
Also see: `src/services/evaluationService.ts` for runtime decision logic in a separate service.
Risk if wrong: Business rules drift across routes and UIs, making rollback and publish behavior inconsistent.

## Repository pattern
Where to look: `src/repositories/featureFlagRepository.ts` — `getFeatureFlagByKeyWithActiveVersion()` and `createFlagWithInitialVersion()` isolate Prisma query shape and write orchestration.
Also see: `src/repositories/exposureMetricRepository.ts` for aggregate metric persistence.
Risk if wrong: Data access leaks into unrelated layers and the evaluator starts depending on fragile query details.

## Zod validation boundary
Where to look: `src/lib/validation/featureFlagSchemas.ts` — `createFlagSchema`, `publishVersionSchema`, `rollbackSchema`.
Also see: `src/lib/validation/sdkSchemas.ts` for the service-facing API contract.
Risk if wrong: Malformed rollout configs or SDK payloads reach business logic and produce undefined behavior.

## Auth/session flow
Where to look: `src/services/authService.ts` — `loginUser()` creates a session token and persists its hash.
Also see: `src/lib/auth/session.ts` where `requireUserSession()` and `requireServiceAccount()` resolve trusted identity from requests.
Risk if wrong: Expired or forged sessions remain valid.

## Role-based access control
Where to look: `src/lib/auth/permissions.ts` — `permissionMatrix`, `hasPermission()`, `assertPermission()`.
Also see: `src/lib/http/route-context.ts` where permissions are enforced for routes.
Risk if wrong: Viewers or operators may gain control-plane actions they should not have.

## Status and state transitions
Where to look: `src/services/featureFlagService.ts` — `publishFlagVersion()` promotes a new active version and `rollbackFeatureFlag()` guards the rollback transition.
Also see: `tests/state/rollback-transition.test.ts` for the invalid transition case.
Risk if wrong: Operators can activate unpublished or unrelated versions.

## Runtime decision engine
Where to look: `src/services/evaluationService.ts` — `evaluateFlag()` applies kill switches, dependencies, segment checks, percentage rollout, caching, and metrics.
Also see: `src/lib/flags/bucketing.ts` and `src/lib/flags/segments.ts`.
Risk if wrong: Services get non-deterministic or unsafe rollout answers.

## Caching hot decisions
Where to look: `src/services/evaluationService.ts` — `snapshotCache`, `decisionCache`, and `invalidateFlagCaches()`.
Also see: `src/lib/cache/inMemoryCache.ts` for the TTL cache primitive.
Risk if wrong: Publish/rollback operations leave stale behavior active in services.
Three verified caveats worth teaching (details and exercises in
`guided-reading-path.md`, Step 13): invalidation reaches only the current
process, so a second instance stays stale up to the 15s/5s TTLs; the cache
map is unbounded and evicts expired keys only when the same key is read
again (`inMemoryCache.ts:22-25`); and caching never skips the exposure
metric write, which runs on cache hits too (`evaluationService.ts:101-115`).

## Audit-friendly versioning
Where to look: `prisma/schema.prisma` — `FeatureFlag.activeVersionId` plus `FlagVersion`.
Also see: `src/services/featureFlagService.ts` where new versions are appended instead of overwritten.
Risk if wrong: You lose rollback confidence and cannot answer which config was live.

## Aggregate metrics design
Where to look: `src/repositories/exposureMetricRepository.ts` — `incrementExposureMetric()` uses an upsert over a daily aggregate key.
Also see: `src/services/exposureMetricService.ts` for dashboard shaping.
Risk if wrong: Exposure tracking becomes too expensive or too weak for operator decisions.

## Machine-to-machine integration
Where to look: `src/app/api/sdk/evaluate/route.ts` — service auth and evaluation entry point.
Also see: `src/sdk/featureRolloutClient.ts` for the consumer-side integration shape.
Risk if wrong: Each service re-implements feature evaluation and diverges.

## Multi-tenancy not included
Where to look: `docs/architecture/auth-and-permissions.md` — “Multi-tenancy is intentionally not included” section.
Also see: `prisma/schema.prisma` for the current single-tenant data model.
Risk if wrong: A later tenanting retrofit could leak cross-tenant flags if repository filters are not first-class.
