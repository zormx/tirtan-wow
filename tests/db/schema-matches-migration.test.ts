import { describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";

/**
 * Checks that the hand-written SQL migration creates exactly the columns declared in prisma/schema.prisma
 * (names and nullability). This is the guard for the case where `prisma migrate` cannot run locally.
 */

type ModelColumns = Record<string, { required: boolean }>;

function parseSchemaModels(schema: string): Record<string, ModelColumns> {
  const modelNames = new Set([...schema.matchAll(/^model\s+(\w+)\s*\{/gm)].map((m) => m[1] as string));
  const models: Record<string, ModelColumns> = {};
  for (const match of schema.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
    const [, name, body] = match;
    const columns: ModelColumns = {};
    for (const rawLine of (body ?? "").split("\n")) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//") || line.startsWith("@@")) continue;
      const field = /^(\w+)\s+([\w]+)(\[\])?(\?)?/.exec(line);
      if (!field) continue;
      const [, fieldName, type, isList, optional] = field;
      if (!fieldName || !type) continue;
      if (isList || modelNames.has(type)) continue; // relation fields have no column
      columns[fieldName] = { required: !optional };
    }
    models[name as string] = columns;
  }
  return models;
}

describe("prisma schema and SQL migration", () => {
  it("every scalar field in schema.prisma has a matching column with the same nullability", async () => {
    const root = path.resolve(__dirname, "../..");
    const schema = fs.readFileSync(path.join(root, "prisma/schema.prisma"), "utf8");
    const sql = fs.readFileSync(path.join(root, "prisma/migrations/20261220000000_init/migration.sql"), "utf8");
    const models = parseSchemaModels(schema);
    expect(Object.keys(models).length).toBeGreaterThan(10);

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "titan-schema-"));
    const client = createClient({ url: `file:${path.join(dir, "check.db")}` });
    await client.executeMultiple(sql);

    const problems: string[] = [];
    for (const [model, columns] of Object.entries(models)) {
      const info = await client.execute(`PRAGMA table_info("${model}")`);
      if (info.rows.length === 0) {
        problems.push(`table ${model} missing`);
        continue;
      }
      const actual = new Map(info.rows.map((row) => [String(row.name), Number(row.notnull) === 1]));
      for (const [field, { required }] of Object.entries(columns)) {
        if (!actual.has(field)) problems.push(`${model}.${field} missing in SQL`);
        else if (actual.get(field) !== required) problems.push(`${model}.${field} nullability differs`);
      }
      for (const column of actual.keys()) {
        if (!(column in columns)) problems.push(`${model}.${column} exists in SQL but not in schema`);
      }
    }
    client.close();
    fs.rmSync(dir, { recursive: true, force: true });
    expect(problems).toEqual([]);
  });
});
