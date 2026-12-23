import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrls, forNodePostgres } from "./database-url";

export async function createClient(): Promise<PrismaClient> {
  const { pooled } = databaseUrls();
  if (pooled) {
    const { PrismaPg } = await import("@prisma/adapter-pg");
    const adapter = new PrismaPg({ connectionString: forNodePostgres(pooled), max: 5 });
    return new PrismaClient({ adapter });
  }

  const client = await createMemoryClient();
  const { seedDemo } = await import("./demo/seed");
  await seedDemo(client);
  return client;
}

/** In-memory Postgres with the real migrations applied. Also used by the tests. */
export async function createMemoryClient(): Promise<PrismaClient> {
  const [{ PGlite }, { PrismaPGlite }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("pglite-prisma-adapter"),
  ]);
  const pg = new PGlite();
  const root = path.join(process.cwd(), "prisma/migrations");
  const entries = await readdir(root, { withFileTypes: true });
  for (const dir of entries.filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
    await pg.exec(await readFile(path.join(root, dir, "migration.sql"), "utf8"));
  }
  return new PrismaClient({ adapter: new PrismaPGlite(pg) });
}
