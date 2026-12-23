// Applies migrations during production builds. Preview builds skip this so a pull
// request can never change the production schema before it is merged.
import { spawnSync } from "node:child_process";
import { databaseUrls } from "../src/lib/database-url.ts";

const { VERCEL_ENV, RUN_MIGRATIONS } = process.env;

if (!databaseUrls().pooled) {
  console.log("No database is connected: skipping migrations, the app will run in demo mode.");
} else if (VERCEL_ENV === "production" || RUN_MIGRATIONS === "1") {
  const { status } = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit" });
  process.exit(status ?? 1);
} else {
  console.log("Not a production build: skipping migrations.");
}
