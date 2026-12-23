import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { HALF_LIFE_DAYS, SCORE_SCALE, WEIGHTS } from "./scoring";

type Client = PrismaClient | Prisma.TransactionClient;

const age = (column: string) =>
  Prisma.raw(
    `POWER(0.5, GREATEST(0, EXTRACT(EPOCH FROM (NOW() AT TIME ZONE 'UTC' - ${column}))) / 86400.0 / ${HALF_LIFE_DAYS})`,
  );

/** Recomputes the sustained score for one product, or all of them when no id is given. */
export async function refreshVisibility(client: Client, productId?: string) {
  const filter = productId ? Prisma.sql`WHERE p."id" = ${productId}` : Prisma.empty;
  const w = (value: number) => Prisma.raw(String(value));

  return client.$executeRaw`
    UPDATE "Product" p SET "visibilityScore" = 100 * (1 - EXP(-(
        ${w(WEIGHTS.vote)} * COALESCE((SELECT SUM(${age('v."createdAt"')}) FROM "Vote" v WHERE v."productId" = p."id"), 0)
      + ${w(WEIGHTS.comment)} * COALESCE((SELECT SUM(${age("c.at")}) FROM (
          SELECT MAX("createdAt") AS at FROM "Comment"
          WHERE "productId" = p."id" AND "userId" <> p."ownerId" AND "deletedAt" IS NULL
          GROUP BY "userId", DATE("createdAt")) c), 0)
      + ${w(WEIGHTS.reviewStar)} * COALESCE((SELECT SUM(r."rating" * ${age('r."createdAt"')}) FROM "Review" r WHERE r."productId" = p."id"), 0)
      + ${w(WEIGHTS.update)} * COALESCE((SELECT SUM(${age("u.at")}) FROM (
          SELECT MAX("createdAt") AS at FROM "MakerUpdate"
          WHERE "productId" = p."id" GROUP BY DATE("createdAt")) u), 0)
      + ${w(WEIGHTS.click)} * COALESCE((SELECT SUM(${age('k."createdAt"')}) FROM "Click" k WHERE k."productId" = p."id"), 0)
    ) / ${w(SCORE_SCALE)}))
    ${filter}`;
}
