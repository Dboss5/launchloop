import "server-only";
import { db } from "./db";

/** Fixed window counter in Postgres, so it holds across serverless instances. */
export async function withinLimit(key: string, max: number, windowSeconds: number) {
  const prisma = await db();
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, (NOW() AT TIME ZONE 'UTC') + ${windowSeconds}::int * INTERVAL '1 second')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."expiresAt" < NOW() AT TIME ZONE 'UTC' THEN 1 ELSE "RateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" < NOW() AT TIME ZONE 'UTC' THEN EXCLUDED."expiresAt" ELSE "RateLimit"."expiresAt" END
    RETURNING "count"`;
  return rows[0].count <= max;
}
