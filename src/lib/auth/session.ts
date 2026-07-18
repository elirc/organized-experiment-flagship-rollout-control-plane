/**
 * What this file does: Resolves authenticated users and service accounts from incoming requests.
 * What calls it: src/lib/http/route-context.ts and any code path that needs request identity.
 * What it calls: src/lib/db.ts, src/lib/auth/token.ts, and shared HTTP errors.
 * One thing a junior engineer would likely get wrong: Trusting client-provided role headers instead of resolving identity from a server-controlled token.
 */
import { type ServiceAccount, type UserRole } from "@prisma/client";
import { type NextRequest } from "next/server";

import { prisma } from "@/lib/db";
import { UnauthorizedError } from "@/lib/http/errors";
import { hashToken } from "@/lib/auth/token";

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
};

export type AuthenticatedService = Pick<ServiceAccount, "id" | "name" | "slug" | "isActive"> & {
  allowedEnvironments: string[];
};

const SESSION_COOKIE_NAME = "flagship_session";

export async function requireUserSession(request: NextRequest): Promise<AuthenticatedUser> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!rawToken) {
    throw new UnauthorizedError();
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: true },
  });

  if (!session || session.expiresAt <= new Date()) {
    throw new UnauthorizedError("Session expired");
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: session.user.role,
  };
}

export async function requireServiceAccount(request: NextRequest): Promise<AuthenticatedService> {
  const authorizationHeader = request.headers.get("authorization");

  if (!authorizationHeader?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Service token required");
  }

  const token = authorizationHeader.slice("Bearer ".length);
  const serviceAccount = await prisma.serviceAccount.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  // ⚠️ SENIOR NOTE: The active check belongs in the server auth layer, not only in the admin UI, because stale clients can keep sending revoked keys.
  if (!serviceAccount || !serviceAccount.isActive) {
    throw new UnauthorizedError("Service token invalid");
  }

  const allowedEnvironments = Array.isArray(serviceAccount.allowedEnvironments)
    ? serviceAccount.allowedEnvironments.map(String)
    : [];

  return {
    id: serviceAccount.id,
    name: serviceAccount.name,
    slug: serviceAccount.slug,
    isActive: serviceAccount.isActive,
    allowedEnvironments,
  };
}

export const sessionCookieName = SESSION_COOKIE_NAME;
