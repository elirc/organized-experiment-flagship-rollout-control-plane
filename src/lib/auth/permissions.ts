/**
 * What this file does: Centralizes role-based permissions so the UI and API can reason about the same access policy.
 * What calls it: src/lib/http/route-context.ts and admin UI helpers that gate actions.
 * What it calls: UserRole from Prisma types.
 * One thing a junior engineer would likely get wrong: Duplicating permission checks inside each route, which drifts over time and produces inconsistent security behavior.
 */
import { UserRole } from "@prisma/client";

import { ForbiddenError } from "@/lib/http/errors";

export type Permission =
  | "flags:read"
  | "flags:write"
  | "flags:publish"
  | "segments:read"
  | "segments:write"
  | "services:read"
  | "services:write"
  | "metrics:read";

const permissionMatrix: Record<Permission, UserRole[]> = {
  "flags:read": [UserRole.ADMIN, UserRole.OPERATOR, UserRole.VIEWER],
  "flags:write": [UserRole.ADMIN, UserRole.OPERATOR],
  "flags:publish": [UserRole.ADMIN],
  "segments:read": [UserRole.ADMIN, UserRole.OPERATOR, UserRole.VIEWER],
  "segments:write": [UserRole.ADMIN, UserRole.OPERATOR],
  "services:read": [UserRole.ADMIN, UserRole.OPERATOR, UserRole.VIEWER],
  "services:write": [UserRole.ADMIN],
  "metrics:read": [UserRole.ADMIN, UserRole.OPERATOR, UserRole.VIEWER],
};

export function hasPermission(role: UserRole, permission: Permission) {
  return permissionMatrix[permission].includes(role);
}

export function assertPermission(role: UserRole, permission: Permission) {
  // ⚠️ SENIOR NOTE: Permission checks should live behind named capabilities so adding a new role does not require auditing every route for raw role comparisons.
  if (!hasPermission(role, permission)) {
    throw new ForbiddenError(`Role ${role} cannot perform ${permission}`);
  }
}
