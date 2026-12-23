import { beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createMemoryClient } from "@/lib/db-client";
import { seedDemo } from "@/lib/demo/seed";
import { award, DAILY_LIMIT, POINT_RULES, revoke } from "@/lib/points";
import { refreshVisibility } from "@/lib/ranking";
import { visibilityScore, type Activity } from "@/lib/scoring";

let prisma: PrismaClient;
beforeAll(async () => {
  prisma = await createMemoryClient();
  await seedDemo(prisma);
});

it("migrations match the schema and the seed's counters match its rows", async () => {
  const products = await prisma.product.findMany({ include: { _count: { select: { votes: true, comments: true, reviews: true, clicks: true } } } });
  expect(products).toHaveLength(12);
  for (const p of products) {
    expect([p.voteCount, p.commentCount, p.reviewCount, p.clickCount]).toEqual([p._count.votes, p._count.comments, p._count.reviews, p._count.clicks]);
  }
});

it("the SQL score agrees with the documented formula", async () => {
  await refreshVisibility(prisma);
  const p = await prisma.product.findUniqueOrThrow({
    where: { slug: "tracewick" },
    include: { votes: true, clicks: true, reviews: true, updates: true, comments: true },
  });
  const age = (d: Date) => (Date.now() - d.getTime()) / 86_400_000;
  const activity: Activity[] = [
    ...p.votes.map((v) => ({ kind: "vote" as const, ageDays: age(v.createdAt) })),
    ...p.clicks.map((c) => ({ kind: "click" as const, ageDays: age(c.createdAt) })),
    ...p.reviews.map((r) => ({ kind: "reviewStar" as const, ageDays: age(r.createdAt), multiplier: r.rating })),
    ...p.updates.map((u) => ({ kind: "update" as const, ageDays: age(u.createdAt) })),
    ...p.comments.filter((c) => c.userId !== p.ownerId).map((c) => ({ kind: "comment" as const, ageDays: age(c.createdAt) })),
  ];
  expect(p.visibilityScore).toBeCloseTo(visibilityScore(activity), 1);
});

it("pays points once per action, caps them daily and takes them back", async () => {
  const id = "demo-maker";
  const balance = async () => (await prisma.user.findUniqueOrThrow({ where: { id } })).peerPoints;
  const start = await balance();
  await prisma.$transaction((tx) => award(tx, id, "review", "x"));
  await prisma.$transaction((tx) => award(tx, id, "review", "x"));
  expect(await balance()).toBe(start + POINT_RULES.review.points);
  await prisma.$transaction((tx) => revoke(tx, id, "review", "x"));
  expect(await balance()).toBe(start);
  for (let i = 0; i < DAILY_LIMIT + 3; i++) await prisma.$transaction((tx) => award(tx, id, "comment", `c${i}`));
  expect(await balance()).toBe(start + DAILY_LIMIT * POINT_RULES.comment.points);
});

it("locks every table against Supabase's public web API", async () => {
  const open = await prisma.$queryRaw`SELECT relname::text AS name FROM pg_class WHERE relkind = 'r' AND relnamespace = 'public'::regnamespace AND NOT relrowsecurity`;
  expect(open).toEqual([]);
});
