# Domain Model

```mermaid
erDiagram
  User ||--o{ Session : owns
  User ||--o{ FeatureFlag : creates
  User ||--o{ FlagVersion : publishes
  FeatureFlag ||--o{ FlagVersion : versions
  FeatureFlag ||--o{ ExposureMetric : aggregates
  FlagVersion ||--o{ RolloutRule : contains
  FlagVersion ||--o{ FlagDependency : requires
  FlagVersion ||--o{ ExposureMetric : aggregates
  Segment ||--o{ RolloutRule : targets
  FeatureFlag ||--o{ FlagDependency : required_by
  ServiceAccount ||--o{ ExposureMetric : attributed_to
```

Entities:

- `User`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/authService.ts`
  Purpose: human admins/operators/viewers who access the control plane.

- `Session`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/authService.ts`
  Purpose: server-controlled login state resolved by `src/lib/auth/session.ts`.

- `ServiceAccount`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/serviceAccountService.ts`
  Purpose: machine identity for SDK callers, scoped by allowed environments.

- `Segment`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/segmentService.ts`
  Purpose: reusable audience definitions matched by `src/lib/flags/segments.ts`.

- `FeatureFlag`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/featureFlagService.ts`
  Purpose: top-level operator-managed flag with lifecycle state and kill switch.

- `FlagVersion`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/featureFlagService.ts`
  Purpose: immutable rollout configuration snapshots used for publish and rollback.

- `RolloutRule`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/featureFlagService.ts`
  Purpose: environment + segment + percentage targeting entries evaluated in `src/services/evaluationService.ts`.

- `FlagDependency`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/featureFlagService.ts`
  Purpose: version-level requirement edges checked recursively in `src/services/evaluationService.ts`.

- `ExposureMetric`
  Schema/model: `prisma/schema.prisma`
  Primary service: `src/services/exposureMetricService.ts`
  Purpose: aggregated exposure counts for operator dashboards.
