/**
 * Applies the SQL files in prisma/migrations to the SQLite database in DATABASE_URL.
 *
 * Why this exists: `prisma migrate` needs a native schema engine that is downloaded at runtime.
 * On machines where that download is blocked, this script applies the same migration files directly.
 * Each migration runs once, inside a transaction, and is recorded in the `_titan_migrations` table.
 *
 * Usage: npm run db:apply
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

const MIGRATIONS_DIR = path.resolve("prisma/migrations");
const url = process.env.DATABASE_URL?.trim() || "file:./data/titan-shop.db";

async function main() {
  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length);
    if (filePath !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  }

  const client = createClient({ url });
  await client.execute("PRAGMA foreign_keys = ON");
  await client.execute(
    "CREATE TABLE IF NOT EXISTS _titan_migrations (name TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL)",
  );

  const applied = new Set(
    (await client.execute("SELECT name FROM _titan_migrations")).rows.map((row) => String(row.name)),
  );

  const folders = fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  let count = 0;
  for (const name of folders) {
    if (applied.has(name)) continue;
    const sqlPath = path.join(MIGRATIONS_DIR, name, "migration.sql");
    if (!fs.existsSync(sqlPath)) continue;
    const sql = fs.readFileSync(sqlPath, "utf8");

    // One script per migration: BEGIN, the migration, the bookkeeping row, COMMIT.
    // If any statement fails, ROLLBACK runs and the migration is not recorded.
    const recordSql = `INSERT INTO _titan_migrations (name, applied_at) VALUES ('${name}', '${new Date().toISOString()}');`;
    try {
      await client.executeMultiple(`BEGIN;\n${sql}\n${recordSql}\nCOMMIT;`);
    } catch (error) {
      await client.executeMultiple("ROLLBACK;").catch(() => undefined);
      throw new Error(`Migration ${name} failed and was rolled back: ${error instanceof Error ? error.message : String(error)}`);
    }
    count += 1;
    console.log(`applied ${name}`);
  }

  console.log(count === 0 ? "database is up to date" : `${count} migration(s) applied`);
  client.close();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
