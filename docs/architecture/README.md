# Architecture Overview

Flagship is a Next.js control plane for runtime feature rollout. The web app lives in `src/app/**`, request auth and HTTP helpers live in `src/lib/http/**` and `src/lib/auth/**`, business rules live in `src/services/**`, and database access is isolated in `src/repositories/**`.

Top-level layers:

- `src/app` contains the UI pages and REST routes. Examples: `src/app/flags/page.tsx` renders the flag console, and `src/app/api/flags/route.ts` handles list/create requests.
- `src/components` contains client-side control plane surfaces. `src/components/flags/FlagConsole.tsx` is the main admin UI for versioned flag operations.
- `src/hooks` wraps the REST API for React Query consumers. `src/hooks/useFeatureFlags.ts` is the main read/write client boundary for flags.
- `src/lib` contains cross-cutting concerns. `src/lib/http/route-context.ts` owns route protection, `src/lib/auth/session.ts` resolves user/service identity, and `src/lib/validation/featureFlagSchemas.ts` owns write contracts.
- `src/services` contains business logic. `src/services/featureFlagService.ts` owns versioning, rollback, and kill switches, while `src/services/evaluationService.ts` owns runtime decisioning.
- `src/repositories` contains Prisma-backed data access. `src/repositories/featureFlagRepository.ts` issues the flag/version/rule queries used by both admin and SDK flows.
- `src/sdk/featureRolloutClient.ts` shows how another service would integrate with the evaluator over REST.
- `prisma/schema.prisma` defines the relational model and `prisma/seed.ts` seeds example users, segments, flags, and service credentials.

The architectural center of gravity is the evaluator path:

1. `src/app/api/sdk/evaluate/route.ts`
2. `src/lib/http/route-context.ts`
3. `src/lib/auth/session.ts`
4. `src/lib/validation/sdkSchemas.ts`
5. `src/services/evaluationService.ts`
6. `src/repositories/featureFlagRepository.ts`
7. `src/services/exposureMetricService.ts`
8. `src/repositories/exposureMetricRepository.ts`

That path is why the project uses REST instead of tRPC: multiple services need the same runtime decision engine, not just the Next.js UI.
