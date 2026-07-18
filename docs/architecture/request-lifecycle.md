# Request Lifecycle

Request: Admin creates a new feature flag
1. `src/app/api/flags/route.ts` — `POST` receives JSON and enters `withUserRoute(request, "flags:write", ...)`.
2. `src/lib/http/route-context.ts` — `withUserRoute()` resolves the session and checks `flags:write`.
3. `src/lib/auth/session.ts` — `requireUserSession()` loads the user from the session cookie.
4. `src/lib/auth/permissions.ts` — `assertPermission()` verifies the caller's role.
5. `src/services/featureFlagService.ts` — `createFeatureFlag()` parses with `createFlagSchema`, validates rollout priorities, resolves dependency keys, and opens a Prisma transaction.
6. `src/repositories/featureFlagRepository.ts` — `createFlagWithInitialVersion()` writes `FeatureFlag`, `FlagVersion`, `RolloutRule`, and `FlagDependency`.
7. `src/services/evaluationService.ts` — `invalidateFlagCaches(flag.key)` clears hot evaluator cache entries after the write.
8. Returns `201` with the created flag payload.

Request: Service evaluates one flag in real time
1. `src/app/api/sdk/evaluate/route.ts` — `POST` parses the SDK payload with `evaluationRequestSchema`.
2. `src/lib/http/route-context.ts` — `withServiceRoute()` authenticates the bearer token.
3. `src/lib/auth/session.ts` — `requireServiceAccount()` resolves the service account.
4. `src/app/api/sdk/evaluate/route.ts` — environment access is checked against `serviceAccount.allowedEnvironments`.
5. `src/services/evaluationService.ts` — `evaluateFlag()` loads the flag snapshot, checks the kill switch, resolves dependencies, matches segments, computes percentage rollout, caches the result, and records exposure metrics.
6. `src/repositories/featureFlagRepository.ts` — `getFeatureFlagByKeyWithActiveVersion()` loads the active version, rules, segments, and dependencies.
7. `src/services/exposureMetricService.ts` — `recordExposureMetric()` prepares the daily bucket.
8. `src/repositories/exposureMetricRepository.ts` — `incrementExposureMetric()` upserts the aggregate counter.
9. Returns `200` with `{ flagKey, enabled, variant, reason, versionNumber, fromCache }`.

Request: Admin rolls back a flag to a previous published version
1. `src/app/api/flags/[flagId]/rollback/route.ts` — `POST` enters `withUserRoute(request, "flags:publish", ...)`.
2. `src/lib/http/route-context.ts` — user session and publish permission are enforced.
3. `src/services/featureFlagService.ts` — `rollbackFeatureFlag()` parses `rollbackSchema`, loads the flag, verifies the target version belongs to the flag and is published, then calls the repository write.
4. `src/repositories/featureFlagRepository.ts` — `rollbackFlag()` repoints `activeVersionId` and clears the kill switch.
5. `src/services/evaluationService.ts` — `invalidateFlagCaches(flag.key)` removes stale decisions.
6. Returns `200` with the refreshed flag detail.

Request: Viewer attempts to provision a service account and is rejected
1. `src/app/api/services/route.ts` — `POST` enters `withUserRoute(request, "services:write", ...)`.
2. `src/lib/http/route-context.ts` — `withUserRoute()` resolves the session.
3. `src/lib/auth/session.ts` — `requireUserSession()` returns the viewer role.
4. `src/lib/auth/permissions.ts` — `assertPermission()` rejects because `VIEWER` is not allowed for `services:write`.
5. `src/lib/http/responses.ts` — `fail()` converts the thrown `ForbiddenError` into JSON.
6. Returns `403` with `{ error: { code: "FORBIDDEN", ... } }`.
