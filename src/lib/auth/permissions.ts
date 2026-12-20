import { z } from "zod";
import { DEFAULT_ADMIN_PERMISSIONS, PERMISSIONS, type Permission, type Role } from "@/lib/domain/constants";
import { ForbiddenError } from "@/lib/errors";

export const STAFF_ROLES: readonly Role[] = ["OWNER", "ADMIN", "SUPPORT"];

export type PermissionHolder = { role: string; permissions: string };

export const permissionListSchema = z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length);

/** Parses the stored JSON permission list. Invalid data grants nothing. */
export function parsePermissions(raw: string): Permission[] {
  try {
    const parsed = permissionListSchema.safeParse(JSON.parse(raw));
    return parsed.success ? [...new Set(parsed.data)] : [];
  } catch {
    return [];
  }
}

export function isStaffRole(role: string): boolean {
  return STAFF_ROLES.includes(role as Role);
}

/** Owner has every permission. Admins and support staff get only their stored list. */
export function hasPermission(user: PermissionHolder, permission: Permission): boolean {
  if (user.role === "OWNER") return true;
  if (user.role !== "ADMIN" && user.role !== "SUPPORT") return false;
  return parsePermissions(user.permissions).includes(permission);
}

export function requirePermission(user: PermissionHolder | null, permission: Permission): void {
  if (!user || !hasPermission(user, permission)) {
    throw new ForbiddenError();
  }
}

export function requireOwner(user: PermissionHolder | null): void {
  if (!user || user.role !== "OWNER") throw new ForbiddenError("این عملیات فقط برای مالک سایت مجاز است.");
}

export function defaultPermissionsFor(role: string): Permission[] {
  if (role === "ADMIN") return [...DEFAULT_ADMIN_PERMISSIONS];
  if (role === "SUPPORT") return ["tickets", "sell_requests"];
  return [];
}
