import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { getSessionSecret, isSecureCookieContext } from "@/lib/env";
import { parsePermissions } from "@/lib/auth/permissions";

export const SESSION_COOKIE_NAME = "titan_session";
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const TOUCH_INTERVAL_MS = 60 * 60 * 1000;

export type CurrentUser = {
  id: string;
  role: string;
  permissions: string;
  displayName: string | null;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  telegramId: string | null;
  discordId: string | null;
  preferredContact: string;
  sessionId: string;
};

function hashToken(token: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(token).digest("hex");
}

async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieContext(),
    path: "/",
    expires: expiresAt,
  });
}

async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: isSecureCookieContext(), path: "/", maxAge: 0 });
}

/** Creates a new session. Any previous session cookie is revoked (prevents session fixation). */
export async function startSession(userId: string): Promise<void> {
  const previous = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (previous) {
    await db.session.updateMany({
      where: { tokenHash: hashToken(previous), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  });
  await setSessionCookie(token, expiresAt);
}

/** Resolves the current user from the session cookie. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token || token.length > 200) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) return null;
  if (session.user.disabledAt) return null;

  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    await db.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => undefined);
  }

  const user = session.user;
  return {
    id: user.id,
    role: user.role,
    permissions: user.permissions,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    telegramId: user.telegramId,
    discordId: user.discordId,
    preferredContact: user.preferredContact,
    sessionId: session.id,
  };
});

export async function endCurrentSession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.session.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  await clearSessionCookie();
}

export async function endAllSessionsForUser(userId: string): Promise<void> {
  await db.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  await clearSessionCookie();
}

export function userPermissionList(user: Pick<CurrentUser, "permissions">) {
  return parsePermissions(user.permissions);
}
