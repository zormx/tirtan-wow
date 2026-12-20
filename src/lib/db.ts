import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";
import { getDatabaseUrl } from "@/lib/env";

function ensureSqliteDirectory(url: string) {
  if (!url.startsWith("file:")) return;
  const filePath = url.slice("file:".length);
  if (filePath === ":memory:") return;
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

function createPrismaClient(): PrismaClient {
  const url = getDatabaseUrl();
  ensureSqliteDirectory(url);
  const adapter = new PrismaLibSql({ url });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { titanPrisma?: PrismaClient };

// One client per process. SQLite is a single-node store; see README for deployment limits.
export const db: PrismaClient = globalForPrisma.titanPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.titanPrisma = db;
}
