export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "OPERATOR" | "VIEWER";
};

export type SegmentRecord = {
  id: string;
  name: string;
  description?: string | null;
  rules: Array<{
    attribute: string;
    operator: string;
    value: string | number | boolean | string[];
  }>;
};

export type RolloutRuleRecord = {
  id?: string;
  environment: "DEVELOPMENT" | "STAGING" | "PRODUCTION";
  priority: number;
  percentage: number;
  variant: string;
  enabled: boolean;
  payload?: Record<string, unknown> | null;
  segmentId?: string | null;
  segment?: { id: string; name: string } | null;
};

export type VersionRecord = {
  id: string;
  versionNumber: number;
  changelog?: string | null;
  isPublished: boolean;
  publishedAt?: string | null;
  rolloutRules?: RolloutRuleRecord[];
  dependencies?: Array<{
    id: string;
    requiredVariant?: string | null;
    requiredFlag: { id: string; key: string; name: string };
  }>;
};

export type FeatureFlagRecord = {
  id: string;
  key: string;
  name: string;
  description?: string | null;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  isKillSwitched: boolean;
  activeVersion?: VersionRecord | null;
  versions: VersionRecord[];
};

export type ServiceAccountRecord = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  allowedEnvironments: Array<"DEVELOPMENT" | "STAGING" | "PRODUCTION">;
  createdAt: string;
};

export type DashboardMetricRecord = {
  id: string;
  key: string;
  name: string;
  status: string;
  isKillSwitched: boolean;
  activeVersionNumber: number | null;
  totalExposures: number;
  metrics: Array<{
    environment: string;
    variant: string;
    count: number;
  }>;
};
