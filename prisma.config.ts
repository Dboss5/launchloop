import { defineConfig } from "prisma/config";
import { databaseUrls } from "./src/lib/database-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // The direct connection lets migrations bypass a connection pooler when the host needs that.
  datasource: { url: databaseUrls().direct ?? "" },
});
