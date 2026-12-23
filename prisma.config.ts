import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // DIRECT_URL lets migrations bypass a connection pooler when the host needs that.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
