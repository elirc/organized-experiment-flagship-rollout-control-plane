# Auth And Permissions

Human auth starts in `src/app/api/auth/login/route.ts`, where `loginSchema.parse()` validates the request body before `loginUser()` in `src/services/authService.ts` verifies the password and creates a hashed session record. The cookie name comes from `sessionCookieName` in `src/lib/auth/session.ts`, and `src/app/api/auth/logout/route.ts` clears both the cookie and the session row.

User sessions are resolved in `src/lib/auth/session.ts` by `requireUserSession()`. That function hashes the incoming cookie token, reads `Session` plus `User` from Prisma, rejects expired sessions, and returns a server-trusted `{ id, email, name, role }` object. The key architectural point is that roles come from the database, not from any client header or local storage state.

Route-level authorization is centralized in `src/lib/http/route-context.ts`. `withUserRoute()` calls `requireUserSession()` and then `assertPermission()` from `src/lib/auth/permissions.ts` before the route handler executes. The permission matrix in `src/lib/auth/permissions.ts` is the only place that maps roles to capabilities:

- `flags:read` allows `ADMIN`, `OPERATOR`, `VIEWER`
- `flags:write` allows `ADMIN`, `OPERATOR`
- `flags:publish` allows `ADMIN`
- `segments:write` allows `ADMIN`, `OPERATOR`
- `services:write` allows `ADMIN`

Examples of permission enforcement:

- `src/app/api/flags/route.ts` uses `withUserRoute(request, "flags:read", ...)` for `GET` and `withUserRoute(request, "flags:write", ...)` for `POST`.
- `src/app/api/flags/[flagId]/publish/route.ts` and `src/app/api/flags/[flagId]/rollback/route.ts` require `flags:publish`, so only admins can promote versions or roll back.
- `src/app/api/services/route.ts` requires `services:write` for `POST`, which is why the test in `tests/auth/service-account-route.auth.test.ts` expects a `403` for a viewer.

Service auth is separate from human auth. `src/lib/auth/session.ts` exposes `requireServiceAccount()`, which reads a bearer token, hashes it, and resolves a `ServiceAccount`. `src/app/api/sdk/evaluate/route.ts` uses `withServiceRoute()` from `src/lib/http/route-context.ts` and then applies an environment-scope check before the request reaches `evaluateFlag()` in `src/services/evaluationService.ts`.

Environment scoping is the main isolation boundary for machine callers in this project. `src/app/api/sdk/evaluate/route.ts` checks `serviceAccount.allowedEnvironments.includes(body.environment)` and rejects with `ForbiddenError` if not. The test in `tests/isolation/sdk-environment-scope.test.ts` covers that rejection path.

Multi-tenancy is intentionally not included. To add it later without a rewrite:

- Add `tenantId` to `FeatureFlag`, `FlagVersion`, `Segment`, `ServiceAccount`, and `ExposureMetric` in `prisma/schema.prisma`.
- Extend `requireUserSession()` in `src/lib/auth/session.ts` to return tenant context.
- Thread tenant context through `withUserRoute()` in `src/lib/http/route-context.ts`.
- Add tenant-scoped repository filters in `src/repositories/**` so every flag/segment/service query includes `tenantId`.
- Split platform permissions from org permissions in `src/lib/auth/permissions.ts`.
