/**
 * npm run db:seed            adds the categories (safe to run again)
 * npm run db:seed -- --demo  also adds the fictional demo products, to an empty database only
 */
import { databaseUrls } from "../src/lib/database-url";
import { createClient } from "../src/lib/db-client";
import { seedCategories, seedDemo } from "../src/lib/demo/seed";

async function main() {
  if (!databaseUrls().pooled) throw new Error("Set DATABASE_URL first.");
  const prisma = await createClient();
  try {
    if (process.argv.includes("--demo")) {
      if (await prisma.user.count()) throw new Error("This database already has users. Demo data only goes into an empty one.");
      await seedDemo(prisma);
    } else {
      await seedCategories(prisma);
    }
    console.log("Done.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
