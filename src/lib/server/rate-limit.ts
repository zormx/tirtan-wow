import "server-only";
import crypto from "node:crypto";
import { db } from "@/lib/db";

/**
 * Fixed-window rate limiter stored in the database.
 * Works across processes that share the same SQLite file. It is NOT a distributed limiter:
 * multi-server deployments need a shared store (documented in README).
 */
export async function consumeRateLimit(params: {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const key = `${params.scope}:${crypto.createHash("sha256").update(params.identifier).digest("hex")}`;
  const now = Date.now();
  const windowMs = params.windowSeconds * 1000;

  const existing = await db.rateLimitBucket.findUnique({ where: { key } });
  if (!existing || now - existing.windowStart.getTime() >= windowMs) {
    await db.rateLimitBucket.upsert({
      where: { key },
      create: { key, count: 1, windowStart: new Date(now) },
      update: { count: 1, windowStart: new Date(now) },
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const retryAfterSeconds = Math.ceil((existing.windowStart.getTime() + windowMs - now) / 1000);
  if (existing.count >= params.limit) {
    return { allowed: false, retryAfterSeconds };
  }

  // Conditional increment: if another request changed the count, treat this attempt as limited.
  const updated = await db.rateLimitBucket.updateMany({
    where: { key, count: existing.count },
    data: { count: existing.count + 1 },
  });
  return { allowed: updated.count === 1, retryAfterSeconds };
}
