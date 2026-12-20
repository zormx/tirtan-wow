import "server-only";
import { redirect } from "next/navigation";
import { type CurrentUser, getCurrentUser } from "@/lib/auth/session";
import { hasPermission, isStaffRole } from "@/lib/auth/permissions";
import type { Permission } from "@/lib/domain/constants";
import { safeInternalPath } from "@/lib/server/request";

/** For customer pages: redirects guests to login and returns the user. */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeInternalPath(nextPath))}`);
  }
  return user;
}

/** For staff pages: guests go to login, users without the permission go to /forbidden. */
export async function requireStaff(nextPath: string, permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeInternalPath(nextPath, "/admin"))}`);
  }
  if (!isStaffRole(user.role) || !hasPermission(user, permission)) {
    redirect("/forbidden");
  }
  return user;
}

/** For the admin home page: any staff role may enter; each section checks its own permission. */
export async function requireAnyStaff(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeInternalPath(nextPath, "/admin"))}`);
  }
  if (!isStaffRole(user.role)) redirect("/forbidden");
  return user;
}

/** Non-redirecting check for server components that render partial staff UI. */
export async function currentStaffPermissions(user: CurrentUser | null): Promise<Permission[]> {
  if (!user) return [];
  const all: Permission[] = ["catalog", "orders", "payments", "sell_requests", "tickets", "users", "settings"];
  return all.filter((permission) => hasPermission(user, permission));
}
