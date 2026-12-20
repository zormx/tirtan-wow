import { defineConfig } from "prisma/config";

// Prisma CLI reads DATABASE_URL from the environment (or from .env via --env-file).
// Default matches the local development database under ./data.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./data/titan-shop.db",
  },
});
