import "server-only";

// Central access to environment variables. Secrets are read here only and never sent to the browser.

const DEV_FALLBACK_SESSION_SECRET = "dev-only-session-secret-change-me-0000000000";

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL?.trim() || "file:./data/titan-shop.db";
}

export function getSessionSecret(): string {
  const value = process.env.SESSION_SECRET?.trim();
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set (at least 32 characters) in production.");
  }
  // Development only: a fixed fallback so local runs work without setup. Never used in production.
  return DEV_FALLBACK_SESSION_SECRET;
}

export function getSiteUrl(): string {
  return (process.env.SITE_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
}

export function isSecureCookieContext(): boolean {
  return getSiteUrl().startsWith("https://");
}

export function getStorageDir(): string {
  return process.env.STORAGE_DIR?.trim() || "./storage";
}
