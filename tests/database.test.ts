import { beforeAll, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: async () => prisma }));
import type { PrismaClient } from "@/generated/prisma/client";
import { createMemoryClient } from "@/lib/db-client";
import { seedDemo } from "@/lib/demo/seed";
import { checkProduct, FAILURES_BEFORE_DOWN } from "@/lib/checks";
import { followFeed, launchBoard, findMatches, leastSeen, searchProducts, upcomingProducts } from "@/lib/queries";
import { FetchError } from "@/lib/safe-fetch";
import { award, DAILY_LIMIT, POINT_RULES, revoke } from "@/lib/points";
import { recountReviews, refreshVisibility, scoreParts } from "@/lib/ranking";
import { SCORE_SCALE, visibilityScore, type Activity } from "@/lib/scoring";

let prisma: PrismaClient;
beforeAll(async () => {
  prisma = await createMemoryClient();
  await seedDemo(prisma);
});

it("migrations match the schema and the seed's counters match its rows", async () => {
  const products = await prisma.product.findMany({ include: { _count: { select: { votes: true, comments: true, views: true, clicks: true } } } });
  expect(products).toHaveLength(14);
  for (const p of products) {
    expect([p.voteCount, p.commentCount, p.viewCount, p.clickCount]).toEqual([p._count.votes, p._count.comments, p._count.views, p._count.clicks]);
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
    ...p.reviews.filter((r) => !r.incentivised).map((r) => ({ kind: "reviewStar" as const, ageDays: age(r.createdAt), multiplier: r.rating })),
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

it("the parts shown on a listing add up to its score", async () => {
  await refreshVisibility(prisma);
  const p = await prisma.product.findUniqueOrThrow({ where: { slug: "standupple" } });
  const parts = await scoreParts(prisma, p.id);
  const raw = Object.values(parts).reduce((a, b) => a + b, 0);
  expect(100 * (1 - Math.exp(-raw / SCORE_SCALE))).toBeCloseTo(p.visibilityScore, 2);
});

it("counts neither rewarded nor year-old reviews, and keeps both", async () => {
  await recountReviews(prisma);
  const rewarded = await prisma.product.findUniqueOrThrow({ where: { slug: "standupple" }, include: { reviews: true } });
  expect([rewarded.reviews.length, rewarded.reviewCount, rewarded.ratingSum]).toEqual([2, 1, 5]);
  const id = "p-quillfern-r0";
  const { updatedAt } = await prisma.review.findUniqueOrThrow({ where: { id } });
  await prisma.review.update({ where: { id }, data: { updatedAt: new Date(Date.now() - 366 * 86_400_000) } });
  await recountReviews(prisma);
  expect((await prisma.product.findUniqueOrThrow({ where: { slug: "quillfern" } })).reviewCount).toBe(0);
  await prisma.review.update({ where: { id }, data: { updatedAt } });
  await recountReviews(prisma);
});

it("keeps closed products findable by name but out of every ranking", async () => {
  const slugs = async (list: Promise<{ slug: string }[]>) => (await list).map((p) => p.slug);
  expect(await slugs(searchProducts({ q: "lumenpost" }).then((r) => r.items))).toEqual(["lumenpost"]);
  expect(await slugs(searchProducts({ take: 100 }).then((r) => r.items))).not.toContain("lumenpost");
  expect(await slugs(leastSeen(50))).not.toContain("lumenpost");
  expect(await slugs(launchBoard("daily", new Date(Date.now() - 420 * 86_400_000)))).not.toContain("lumenpost");
  expect(JSON.stringify(await findMatches({ text: "newsletters" }))).not.toContain("lumenpost");
});

it("shows upcoming products only on Upcoming", async () => {
  expect((await upcomingProducts()).map((p) => p.slug)).toEqual(["harborlight"]);
  expect((await searchProducts({ q: "harborlight" })).total).toBe(0);
});

it("shows followers what changed after they followed", async () => {
  const titles = (await followFeed("demo-maker")).map((e) => e.title);
  expect(titles).toContain("Price is now Subscription, from $49/mo");
  expect(titles).not.toContain("$10k in monthly revenue");
  expect(titles).not.toContain("Price is now Freemium, from $14/mo");
});

it("calls a site down only after several failed days, and brings it back at once", async () => {
  const load = () => prisma.product.findUniqueOrThrow({ where: { slug: "briskmoor" } });
  const fail = async () => { throw new FetchError("down"); };
  const yesterday = () => prisma.product.update({ where: { slug: "briskmoor" }, data: { siteCheckedAt: new Date(Date.now() - 86_400_000) } });
  for (let day = 1; day <= FAILURES_BEFORE_DOWN; day++) {
    await yesterday();
    await checkProduct(prisma, await load(), fail);
    await checkProduct(prisma, await load(), fail); // a second look the same day isn't another strike
    const p = await load();
    expect(p.siteFailures).toBe(day);
    expect(p.siteStatus).toBe(day < FAILURES_BEFORE_DOWN ? "UP" : "DOWN");
  }
  await checkProduct(prisma, await load(), async (url) => ({ url, html: "<p>Plans from $25 a month</p>" }));
  expect(await load()).toMatchObject({ siteStatus: "UP", siteFailures: 0, siteDownSince: null, priceCheck: "FOUND" });
});

it("treats a site that turns robots away as working", async () => {
  const p = await prisma.product.findUniqueOrThrow({ where: { slug: "cuebarn" } });
  const result = await checkProduct(prisma, p, async () => { throw new FetchError("no", { status: 403 }); });
  expect(result).toMatchObject({ up: true, price: "UNREADABLE" });
});
