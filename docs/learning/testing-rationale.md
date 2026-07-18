# Testing Rationale

## `tests/auth/service-account-route.auth.test.ts` — viewer cannot provision a service account
This behavior matters because service credentials in `src/app/api/services/route.ts` are high-blast-radius secrets. If a viewer could call the route successfully, they could create machine identities that bypass normal UI constraints and evaluate flags across services.

A stronger production test suite would also cover:
- admin success for the same route
- operator rejection for `services:write`
- session expiry and missing-session cases through `src/lib/auth/session.ts`

## `tests/validation/segment-schema.test.ts` — segment schema rejects empty rules
This matters because `src/services/evaluationService.ts` treats stored segment rules as trusted input after validation in `src/services/segmentService.ts`. If empty segments were accepted casually, later engineers might interpret them as “match all,” which would silently widen rollouts.

A stronger production test suite would also cover:
- each supported operator in `src/lib/validation/segmentSchemas.ts`
- bad attribute value types
- end-to-end creation through `src/app/api/segments/route.ts`

## `tests/state/rollback-transition.test.ts` — rollback rejects unpublished versions
This matters because rollback in `src/services/featureFlagService.ts` is an operational recovery feature. If unpublished versions were eligible, an emergency rollback could accidentally activate unreviewed config and turn a bad incident into a worse one.

A stronger production test suite would also cover:
- rollback to a valid older published version
- rollback attempts across different flag IDs
- kill-switch clearing behavior after a successful rollback

## `tests/isolation/sdk-environment-scope.test.ts` — service account cannot evaluate a disallowed environment
This matters because environment scope in `src/app/api/sdk/evaluate/route.ts` is the project’s main machine-caller isolation boundary. Missing this check would let staging credentials inspect or influence production rollout behavior.

A stronger production test suite would also cover:
- valid staging evaluation
- inactive service account rejection via `src/lib/auth/session.ts`
- exposure metric writes only after authorization succeeds
