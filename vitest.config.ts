import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "server-only": path.resolve(__dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Tests use dedicated temporary SQLite files; never the development or production database.
    env: { DATABASE_URL: "file:./data/test/titan-shop-test.db" },
    fileParallelism: false,
  },
});
