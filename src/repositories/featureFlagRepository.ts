/**
 * What this file does: Provides the data access layer for feature flags, versions, rollout rules, and dependencies.
 * What calls it: src/services/featureFlagService.ts and src/services/evaluationService.ts.
 * What it calls: src/lib/db.ts and Prisma transaction clients.
 * One thing a junior engineer would likely get wrong: Fetching a flag and then issuing N extra queries for versions, rules, segments, and dependencies inside a loop.
 */
import { Prisma, type Environment, type FlagStatus } from "@prisma/client";

import { prisma } from "@/lib/db";

type DbClient = Prisma.TransactionClient | typeof prisma;

const activeVersionInclude = Prisma.validator<Prisma.FeatureFlagInclude>()({
  activeVersion: {
    include: {
      rolloutRules: {
        include: {
          segment: true,
        },
        orderBy: { priority: "asc" },
      },
      dependencies: {
        include: {
          requiredFlag: {
            include: {
              activeVersion: {
                include: {
                  rolloutRules: {
                    include: { segment: true },
                    orderBy: { priority: "asc" },
                  },
                  dependencies: true,
                },
              },
            },
          },
        },
      },
    },
  },
});

export async function listFeatureFlags() {
  return prisma.featureFlag.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      activeVersion: {
        include: {
          rolloutRules: {
            include: { segment: true },
            orderBy: { priority: "asc" },
          },
          dependencies: {
            include: {
              requiredFlag: {
                select: {
                  id: true,
                  key: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      versions: {
        orderBy: { versionNumber: "desc" },
        select: {
          id: true,
          versionNumber: true,
          changelog: true,
          isPublished: true,
          publishedAt: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function getFeatureFlagById(flagId: string) {
  return prisma.featureFlag.findUnique({
    where: { id: flagId },
    include: {
      activeVersion: {
        include: {
          rolloutRules: {
            include: { segment: true },
            orderBy: { priority: "asc" },
          },
          dependencies: {
            include: {
              requiredFlag: {
                select: {
                  id: true,
                  key: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      versions: {
        orderBy: { versionNumber: "desc" },
        include: {
          rolloutRules: {
            include: { segment: true },
            orderBy: { priority: "asc" },
          },
          dependencies: {
            include: {
              requiredFlag: {
                select: {
                  id: true,
                  key: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function getFeatureFlagByKeyWithActiveVersion(flagKey: string) {
  // ⚠️ SENIOR NOTE: The evaluator needs one coherent snapshot; splitting this into multiple lazy reads invites N+1s and inconsistent dependency graphs.
  return prisma.featureFlag.findUnique({
    where: { key: flagKey },
    include: activeVersionInclude,
  });
}

export async function findFlagsByKeys(flagKeys: string[]) {
  return prisma.featureFlag.findMany({
    where: { key: { in: flagKeys } },
    select: {
      id: true,
      key: true,
      name: true,
      activeVersionId: true,
      isKillSwitched: true,
    },
  });
}

export async function createFlagWithInitialVersion(
  db: DbClient,
  input: {
    key: string;
    name: string;
    description?: string;
    status: FlagStatus;
    createdById: string;
    configChecksum: string;
    changelog?: string;
    publishedById?: string;
    publishImmediately: boolean;
    rolloutRules: Array<{
      environment: Environment;
      priority: number;
      percentage: number;
      variant: string;
      enabled: boolean;
      payload?: Prisma.InputJsonValue;
      segmentId?: string;
    }>;
    dependencies: Array<{
      requiredFlagId: string;
      requiredVariant?: string;
    }>;
  },
) {
  // ⚠️ SENIOR NOTE: The service layer wraps this in a transaction because partial version writes would corrupt rollback and evaluation semantics.
  const flag = await db.featureFlag.create({
    data: {
      key: input.key,
      name: input.name,
      description: input.description,
      status: input.status,
      createdById: input.createdById,
    },
  });

  const version = await db.flagVersion.create({
    data: {
      featureFlagId: flag.id,
      versionNumber: 1,
      changelog: input.changelog,
      configChecksum: input.configChecksum,
      isPublished: input.publishImmediately,
      publishedAt: input.publishImmediately ? new Date() : null,
      publishedById: input.publishImmediately ? input.publishedById : null,
    },
  });

  await db.rolloutRule.createMany({
    data: input.rolloutRules.map((rule) => ({
      ...rule,
      payload: rule.payload ?? Prisma.JsonNull,
      flagVersionId: version.id,
    })),
  });

  if (input.dependencies.length > 0) {
    await db.flagDependency.createMany({
      data: input.dependencies.map((dependency) => ({
        flagVersionId: version.id,
        requiredFlagId: dependency.requiredFlagId,
        requiredVariant: dependency.requiredVariant,
      })),
    });
  }

  if (input.publishImmediately) {
    await db.featureFlag.update({
      where: { id: flag.id },
      data: {
        activeVersionId: version.id,
      },
    });
  }

  return db.featureFlag.findUniqueOrThrow({
    where: { id: flag.id },
    include: {
      activeVersion: {
        include: {
          rolloutRules: {
            include: { segment: true },
            orderBy: { priority: "asc" },
          },
          dependencies: {
            include: {
              requiredFlag: {
                select: {
                  id: true,
                  key: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      versions: {
        orderBy: { versionNumber: "desc" },
      },
    },
  });
}

export async function createPublishedVersion(
  db: DbClient,
  input: {
    flagId: string;
    changelog?: string;
    configChecksum: string;
    publishedById: string;
    rolloutRules: Array<{
      environment: Environment;
      priority: number;
      percentage: number;
      variant: string;
      enabled: boolean;
      payload?: Prisma.InputJsonValue;
      segmentId?: string;
    }>;
    dependencies: Array<{
      requiredFlagId: string;
      requiredVariant?: string;
    }>;
  },
) {
  const latest = await db.flagVersion.findFirst({
    where: { featureFlagId: input.flagId },
    orderBy: { versionNumber: "desc" },
    select: { versionNumber: true },
  });

  const version = await db.flagVersion.create({
    data: {
      featureFlagId: input.flagId,
      versionNumber: (latest?.versionNumber ?? 0) + 1,
      changelog: input.changelog,
      configChecksum: input.configChecksum,
      isPublished: true,
      publishedAt: new Date(),
      publishedById: input.publishedById,
    },
  });

  await db.rolloutRule.createMany({
    data: input.rolloutRules.map((rule) => ({
      ...rule,
      payload: rule.payload ?? Prisma.JsonNull,
      flagVersionId: version.id,
    })),
  });

  if (input.dependencies.length > 0) {
    await db.flagDependency.createMany({
      data: input.dependencies.map((dependency) => ({
        flagVersionId: version.id,
        requiredFlagId: dependency.requiredFlagId,
        requiredVariant: dependency.requiredVariant,
      })),
    });
  }

  await db.featureFlag.update({
    where: { id: input.flagId },
    data: {
      activeVersionId: version.id,
      status: "ACTIVE",
    },
  });

  return version;
}

export async function setKillSwitch(flagId: string, isKillSwitched: boolean) {
  return prisma.featureFlag.update({
    where: { id: flagId },
    data: {
      isKillSwitched,
      status: "ACTIVE",
    },
  });
}

export async function rollbackFlag(flagId: string, targetVersionId: string) {
  return prisma.featureFlag.update({
    where: { id: flagId },
    data: {
      activeVersionId: targetVersionId,
      status: "ACTIVE",
      isKillSwitched: false,
    },
  });
}
