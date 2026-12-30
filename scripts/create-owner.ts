/**
 * Creates the first OWNER account from the command line. There is no web route that creates admins.
 *
 * Usage (password is read from an environment variable, never from a file in the repo):
 *   OWNER_PASSWORD='a-long-passphrase' npm run owner:create -- --email you@example.com [--name "Your name"]
 *
 * Check whether an owner already exists (prints "owner-exists" or "no-owner"):
 *   npm run owner:create -- --status
 *
 * Rules: refuses to run when an OWNER already exists; password must be 12+ characters.
 */
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../src/generated/prisma/client";
import { normalizeEmail } from "../src/lib/normalize";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "../src/lib/domain/constants";

function readArg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function main() {
  const url = process.env.DATABASE_URL?.trim() || "file:./data/titan-shop.db";
  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length);
    if (filePath !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  }
  const db = new PrismaClient({ adapter: new PrismaLibSql({ url }) });

  try {
    const existingOwner = await db.user.findFirst({ where: { role: "OWNER" }, select: { id: true } });

    if (process.argv.includes("--status")) {
      console.log(existingOwner ? "owner-exists" : "no-owner");
      return;
    }
    if (existingOwner) throw new Error("An OWNER account already exists. Refusing to create another from the command line.");

    const email = normalizeEmail(readArg("email") ?? "");
    const displayName = (readArg("name") ?? "").trim() || null;
    const password = process.env.OWNER_PASSWORD ?? "";

    if (!email) throw new Error("Pass a valid email with --email.");
    if (password.length < PASSWORD_MIN_LENGTH) throw new Error(`OWNER_PASSWORD must be at least ${PASSWORD_MIN_LENGTH} characters.`);
    if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) throw new Error(`OWNER_PASSWORD must be at most ${PASSWORD_MAX_BYTES} bytes.`);

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await db.user.create({
      data: {
        email,
        displayName,
        passwordHash,
        role: "OWNER",
        permissions: "[]",
        emailVerified: true,
      },
    });
    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: "auth.owner_bootstrap",
        entityType: "User",
        entityId: user.id,
        metadata: "{}",
      },
    });
    console.log(`Owner account created for ${email}. Sign in at /login.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
