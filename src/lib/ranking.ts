import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { HALF_LIFE_DAYS, REVIEW_WINDOW_DAYS, SCORE_SCALE, WEIGHTS } from "./scoring";

type Client = PrismaClient | Prisma.TransactionClient;

const age = (column: string) =>
  Prisma.raw(
    `POWER(0.5, GREATEST(0, EXTRACT(EPOCH FROM (NOW() AT TIME ZONE 'UTC' - ${column}))) / 86400.0 / ${HALF_LIFE_DAYS})`,
  );

const w = (value: number) => Prisma.raw(String(value));

/** What each kind of activity adds to the raw score of the product aliased `p`. */
const PARTS = {
  votes: Prisma.sql`${w(WEIGHTS.vote)} * COALESCE((SELECT SUM(${age('v."createdAt"')}) FROM "Vote" v WHERE v."productId" = p."id"), 0)`,
  comments: Prisma.sql`${w(WEIGHTS.comment)} * COALESCE((SELECT SUM(${age("c.at")}) FROM (
      SELECT MAX("createdAt") AS at FROM "Comment"
      WHERE "productId" = p."id" AND "userId" <> p."ownerId" AND "deletedAt" IS NULL
      GROUP BY "userId", DATE("createdAt")) c), 0)`,
  reviews: Prisma.sql`${w(WEIGHTS.reviewStar)} * COALESCE((SELECT SUM(r."rating" * ${age('r."createdAt"')}) FROM "Review" r WHERE r."productId" = p."id" AND NOT r."incentivised"), 0)`,
  updates: Prisma.sql`${w(WEIGHTS.update)} * COALESCE((SELECT SUM(${age("u.at")}) FROM (
      SELECT MAX("createdAt") AS at FROM "MakerUpdate"
      WHERE "productId" = p."id" GROUP BY DATE("createdAt")) u), 0)`,
  visits: Prisma.sql`${w(WEIGHTS.click)} * COALESCE((SELECT SUM(${age('k."createdAt"')}) FROM "Click" k WHERE k."productId" = p."id"), 0)`,
};
export type ScorePart = keyof typeof PARTS;

/** Recomputes the sustained score for one product, or all of them when no id is given. */
export async function refreshVisibility(client: Client, productId?: string) {
  const filter = productId ? Prisma.sql`WHERE p."id" = ${productId}` : Prisma.empty;
  return client.$executeRaw`
    UPDATE "Product" p SET "visibilityScore" = 100 * (1 - EXP(-(${Prisma.join(Object.values(PARTS), " + ")}) / ${w(SCORE_SCALE)}))
    ${filter}`;
}

/** The same sums the score is made of, one by one, so a listing can show why it ranks where it does. */
export async function scoreParts(client: Client, productId: string): Promise<Record<ScorePart, number>> {
  const columns = Object.entries(PARTS).map(([name, sql]) => Prisma.sql`(${sql})::float8 AS ${Prisma.raw(`"${name}"`)}`);
  const [row] = await client.$queryRaw<Record<ScorePart, number>[]>`SELECT ${Prisma.join(columns)} FROM "Product" p WHERE p."id" = ${productId}`;
  return row;
}

/** Ratings count the past year only, and leave out reviews written in exchange for something. */
export async function recountReviews(client: Client, productId?: string) {
  const filter = productId ? Prisma.sql`WHERE p."id" = ${productId}` : Prisma.empty;
  const counted = Prisma.sql`r."productId" = p."id" AND NOT r."incentivised" AND r."updatedAt" > NOW() AT TIME ZONE 'UTC' - INTERVAL '${Prisma.raw(String(REVIEW_WINDOW_DAYS))} days'`;
  return client.$executeRaw`
    UPDATE "Product" p SET
      "reviewCount" = (SELECT COUNT(*)::int FROM "Review" r WHERE ${counted}),
      "ratingSum" = (SELECT COALESCE(SUM(r."rating"), 0)::int FROM "Review" r WHERE ${counted})
    ${filter}`;
}
