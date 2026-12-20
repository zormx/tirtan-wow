import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { db } from "@/lib/db";

type Tx = Prisma.TransactionClient | PrismaClient;

const FORBIDDEN_METADATA_KEYS = /password|token|secret|cookie|webhook|internal|note|hash/i;

/** Removes keys that could carry secrets or internal notes before writing an audit row. */
export function sanitizeAuditMetadata(input: Record<string, unknown>): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (FORBIDDEN_METADATA_KEYS.test(key)) continue;
    if (value === undefined) continue;
    output[key] = value;
  }
  return output;
}

export async function writeAudit(
  params: {
    actorId: string | null;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
  client: Tx = db,
): Promise<void> {
  await client.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: JSON.stringify(sanitizeAuditMetadata(params.metadata ?? {})),
    },
  });
}
