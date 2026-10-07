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

## Step 13 — prove it with your hands (no install needed)

The pure modules run directly on Node 22+ with type-stripping. Each exercise
has a **Check** that was verified against this commit.

**E1 — Determinism is the contract.** Create `scratch/bucketing.probe.mjs`
(anywhere outside the repo) that imports `computeRolloutBucket` from
`src/lib/flags/bucketing.ts` by absolute `file:///` URL and asserts three
things: the same `(flagKey, subjectKey)` always returns the same bucket; the
same subject gets *different* buckets across different flags; and across
10,000 subjects, roughly 25% (±3 points) land under bucket 25. Run with
`node --experimental-strip-types --test scratch/bucketing.probe.mjs`.
**Check:** 3/3 pass on this commit (verified 2026-10-06). The third assertion
is the one that fails if someone "simplifies" the hash — that's the point.

**E2 — Why not `Math.random()`?** Replace the hash in a *copy* of
`bucketing.ts` with `Math.floor(Math.random()*100)` and rerun E1.
**Check:** test 1 fails. Now explain, in one sentence, what a user at 30%
rollout would experience on each page load. The file's own header comment
says the answer.

**E3 — The environment question.** `computeRolloutBucket` hashes
`flagKey:subjectKey` — the environment is *not* in the hash
(`src/lib/flags/bucketing.ts:10`). So `user-123` has the same bucket in
staging and production for a given flag. Decide whether that's a feature
(staging rehearses exactly what production will do) or a bug (staging can't
explore the other cohort), then **Check:** find where the environment *does*
gate the decision (`evaluationService.ts:171` — rules are filtered by
environment, so the same bucket can still produce different outcomes per
environment via different rule percentages).

**E4 — Cache growth under adversarial keys.** `buildDecisionCacheKey`
(`evaluationService.ts:232-244`) includes the *sorted, serialized subject
attributes*, and `InMemoryCache` (`src/lib/cache/inMemoryCache.ts`) has no
size bound and only evicts a key lazily when that same key is read after
expiry. Write a 10-line scratch script that `set()`s 100,000 entries with
unique keys and a 5s TTL, then inspect `process.memoryUsage().heapUsed`.
**Check:** memory climbs and never comes back down without reads — expired
entries are only deleted on `get()` of the same key (`inMemoryCache.ts:22-25`).
Propose the two standard fixes (size cap + sweep timer) and say what each
costs.

## What a senior reviewer would flag (verified on this commit)

1. **Every evaluation writes to the database — including cache hits.**
   `evaluateFlag` awaits `recordExposureMetric` on the cached path
   (`evaluationService.ts:101-115`) and again on every fresh decision and
   dependency block (`:155-162`, `:196-203`). The write is an upsert into a
   daily aggregate (`exposureMetricRepository.ts`), which is the right shape —
   but the decision cache therefore saves *computation*, not database load,
   and a hot flag's aggregate row becomes a single-row write hotspot. A
   dependency chain multiplies this: one SDK call records one metric per flag
   visited.
2. **Invalidation is single-process.** Publish/rollback/kill-switch all call
   `invalidateFlagCaches(flag.key)` (all four mutation routes do this —
   verified), but `InMemoryCache` lives in one Node process. A second
   instance keeps serving the old snapshot for up to 15s and old decisions
   for up to 5s (`evaluationService.ts:48-49,196,228`). The cache's own
   header comment owns this trade-off; the senior question is what the
   kill-switch SLA actually is, per instance, under load.
3. **The decision cache is unbounded** (E4 above). TTL is 5s, which limits
   the window, but a chatty SDK sending high-cardinality attributes can grow
   the map faster than reads expire it.
4. **Kill switch beats the decision cache — by construction, not by luck.**
   The `isKillSwitched` check happens on the *snapshot* before the decision
   cache is consulted (`evaluationService.ts:80-91`), so a kill is honored
   within the snapshot TTL even though stale decisions are still cached.
   Worth knowing which check order makes this true before refactoring.
