import { Environment, UserRole } from "@prisma/client";

import { prisma } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth/password";
import { hashToken } from "../src/lib/auth/token";

async function main() {
  const adminPassword = hashPassword("Password123!");
  const operatorPassword = hashPassword("Password123!");
  const viewerPassword = hashPassword("Password123!");

  const [admin, operator] = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@flagship.dev" },
      update: { role: UserRole.ADMIN, passwordHash: adminPassword, name: "Admin User" },
      create: {
        email: "admin@flagship.dev",
        name: "Admin User",
        role: UserRole.ADMIN,
        passwordHash: adminPassword,
      },
    }),
    prisma.user.upsert({
      where: { email: "operator@flagship.dev" },
      update: { role: UserRole.OPERATOR, passwordHash: operatorPassword, name: "Operator User" },
      create: {
        email: "operator@flagship.dev",
        name: "Operator User",
        role: UserRole.OPERATOR,
        passwordHash: operatorPassword,
      },
    }),
    prisma.user.upsert({
      where: { email: "viewer@flagship.dev" },
      update: { role: UserRole.VIEWER, passwordHash: viewerPassword, name: "Viewer User" },
      create: {
        email: "viewer@flagship.dev",
        name: "Viewer User",
        role: UserRole.VIEWER,
        passwordHash: viewerPassword,
      },
    }),
  ]);

  const betaSegment = await prisma.segment.upsert({
    where: { name: "beta-testers" },
    update: {
      description: "Early access users with an opt-in beta flag",
      rules: [{ attribute: "beta", operator: "equals", value: true }],
    },
    create: {
      name: "beta-testers",
      description: "Early access users with an opt-in beta flag",
      rules: [{ attribute: "beta", operator: "equals", value: true }],
    },
  });

  const flag = await prisma.featureFlag.upsert({
    where: { key: "checkout.one-click" },
    update: { description: "Example seeded flag for the rollout evaluator", createdById: admin.id },
    create: {
      key: "checkout.one-click",
      name: "One-click checkout",
      description: "Example seeded flag for the rollout evaluator",
      createdById: admin.id,
    },
  });

  const version = await prisma.flagVersion.upsert({
    where: {
      featureFlagId_versionNumber: {
        featureFlagId: flag.id,
        versionNumber: 1,
      },
    },
    update: {
      configChecksum: "seed-v1",
      isPublished: true,
      publishedAt: new Date(),
      publishedById: operator.id,
    },
    create: {
      featureFlagId: flag.id,
      versionNumber: 1,
      configChecksum: "seed-v1",
      changelog: "Initial seeded rollout",
      isPublished: true,
      publishedAt: new Date(),
      publishedById: operator.id,
    },
  });

  await prisma.rolloutRule.deleteMany({ where: { flagVersionId: version.id } });
  await prisma.rolloutRule.createMany({
    data: [
      {
        flagVersionId: version.id,
        environment: Environment.PRODUCTION,
        priority: 1,
        percentage: 25,
        variant: "enabled",
        enabled: true,
        segmentId: betaSegment.id,
      },
      {
        flagVersionId: version.id,
        environment: Environment.STAGING,
        priority: 1,
        percentage: 100,
        variant: "enabled",
        enabled: true,
      },
    ],
  });

  await prisma.featureFlag.update({
    where: { id: flag.id },
    data: {
      activeVersionId: version.id,
      status: "ACTIVE",
    },
  });

  await prisma.serviceAccount.upsert({
    where: { slug: "checkout-api" },
    update: {
      tokenHash: hashToken("svc_checkout_seed"),
      allowedEnvironments: [Environment.STAGING, Environment.PRODUCTION],
      isActive: true,
    },
    create: {
      name: "Checkout API",
      slug: "checkout-api",
      tokenHash: hashToken("svc_checkout_seed"),
      allowedEnvironments: [Environment.STAGING, Environment.PRODUCTION],
      isActive: true,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
