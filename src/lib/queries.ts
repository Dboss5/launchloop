import "server-only";
import { cache } from "react";
import type { Prisma, PricingModel } from "@/generated/prisma/client";
import { db } from "./db";
import { priceLabel } from "./format";
import { periodRange, type Period } from "./periods";
import { adminEmails } from "./admins";
import { matchProducts, type Need } from "./match";
import { launchScore, VELOCITY_WINDOW_HOURS } from "./scoring";

const cardInclude = {
  categories: { select: { slug: true, name: true }, orderBy: { name: "asc" } },
  owner: { select: { name: true, handle: true, image: true } },
} satisfies Prisma.ProductInclude;

export type ProductCardData = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;
export type BoardEntry = ProductCardData & { recentVotes: number };

/** Live products only: not hidden, and past their launch time. */
const visible = (now = new Date()): Prisma.ProductWhereInput => ({ hidden: false, launchAt: { lte: now } });

/** Live products that still work. Only these are ranked, matched or suggested. */
const active = (now = new Date()): Prisma.ProductWhereInput => ({ ...visible(now), discontinuedAt: null, siteStatus: { not: "DOWN" } });
export const isActive = (p: { discontinuedAt: Date | null; siteStatus: string }) => !p.discontinuedAt && p.siteStatus !== "DOWN";

export async function launchBoard(period: Period, at: Date): Promise<BoardEntry[]> {
  const prisma = await db();
  const now = new Date();
  const { start, end } = periodRange(period, at);
  const until = end < now ? end : now;
  const products = await prisma.product.findMany({
    where: { ...active(now), launchAt: { gte: start, lt: end, lte: now } },
    include: cardInclude,
  });
  if (!products.length) return [];

  const ids = products.map((p) => p.id);
  const count = (since: Date) =>
    prisma.vote.groupBy({
      by: ["productId"],
      where: { productId: { in: ids }, createdAt: { gte: since, lte: until } },
      _count: { _all: true },
    });
  const [all, recent] = await Promise.all([
    count(start),
    count(new Date(until.getTime() - VELOCITY_WINDOW_HOURS * 3_600_000)),
  ]);
  const lookup = (rows: typeof all) => new Map(rows.map((r) => [r.productId, r._count._all]));
  const votes = lookup(all);
  const velocity = lookup(recent);

  return products
    .map((p) => ({ ...p, recentVotes: velocity.get(p.id) ?? 0 }))
    .sort(
      (a, b) =>
        launchScore(votes.get(b.id) ?? 0, b.recentVotes) - launchScore(votes.get(a.id) ?? 0, a.recentVotes) ||
        a.launchAt.getTime() - b.launchAt.getTime(),
    );
}

export type Sort = "visibility" | "newest" | "upvotes" | "rating";
export type Filters = {
  q?: string;
  category?: string;
  pricing?: PricingModel;
  platform?: string;
  sort?: Sort;
  take?: number;
  skip?: number;
};

const ORDER: Record<Sort, Prisma.ProductOrderByWithRelationInput[]> = {
  visibility: [{ visibilityScore: "desc" }, { id: "asc" }],
  newest: [{ launchAt: "desc" }, { id: "asc" }],
  upvotes: [{ voteCount: "desc" }, { id: "asc" }],
  rating: [{ visibilityScore: "desc" }, { id: "asc" }],
};

export async function searchProducts(filters: Filters) {
  const prisma = await db();
  const { q, category, pricing, platform, sort = "visibility", take = 20, skip = 0 } = filters;
  const words = (q ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const where: Prisma.ProductWhereInput = {
    // A search by name should still find a closed product, clearly marked. Browsing should not.
    ...(words.length ? visible() : active()),
    ...(category && { categories: { some: { slug: category } } }),
    ...(pricing && { pricingModel: pricing }),
    ...(platform && { platforms: { has: platform } }),
    AND: words.map((word) => {
      const match = { contains: word, mode: "insensitive" as const };
      return {
        OR: [
          { name: match },
          { tagline: match },
          { description: match },
          { categories: { some: { name: match } } },
          { alternatives: { has: word } },
        ],
      };
    }),
  };

  if (sort === "rating") {
    // An average can't be ordered by in Prisma, so rank ids first and then load the page.
    const rows = await prisma.product.findMany({
      where: { ...where, reviewCount: { gt: 0 } },
      select: { id: true, ratingSum: true, reviewCount: true },
      take: 1000,
      orderBy: { visibilityScore: "desc" },
    });
    // Pull small samples toward 3.5 stars so a single 5-star review doesn't win.
    const rating = (p: (typeof rows)[number]) => (p.ratingSum + 3.5 * 3) / (p.reviewCount + 3);
    const ids = rows.sort((a, b) => rating(b) - rating(a)).slice(skip, skip + take).map((r) => r.id);
    const items = await prisma.product.findMany({ where: { id: { in: ids } }, include: cardInclude });
    return { total: rows.length, items: items.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) };
  }

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include: cardInclude, orderBy: ORDER[sort], take, skip }),
  ]);
  return { total, items };
}

const productInclude = {
  ...cardInclude,
  owner: { select: { id: true, name: true, handle: true, image: true, headline: true, peerPoints: true } },
  media: { orderBy: { position: "asc" } },
  updates: { orderBy: { createdAt: "desc" }, take: 20 },
  prices: { orderBy: { createdAt: "desc" }, take: 20 },
  corrections: { orderBy: { createdAt: "desc" }, take: 30, include: { user: { select: { name: true, handle: true } } } },
  _count: { select: { follows: true } },
  reviews: {
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { name: true, handle: true, image: true } },
      _count: { select: { helpful: true } },
    },
  },
  comments: {
    orderBy: { createdAt: "asc" },
    take: 500,
    include: { user: { select: { name: true, handle: true, image: true } } },
  },
} satisfies Prisma.ProductInclude;

export type ProductDetail = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** Loads a product whatever its state. Use canView before showing it. */
export const getProduct = cache(async (slug: string) => {
  const prisma = await db();
  return prisma.product.findUnique({ where: { slug }, include: productInclude });
});

export function isLive(p: { hidden: boolean; launchAt: Date }) {
  return !p.hidden && p.launchAt <= new Date();
}

export const isUpcoming = (p: { hidden: boolean; launchAt: Date; teaser: boolean }) => p.teaser && !p.hidden && p.launchAt > new Date();

export function canView(p: { hidden: boolean; launchAt: Date; teaser: boolean; ownerId: string }, viewer: { id: string; isAdmin: boolean } | null) {
  return isLive(p) || isUpcoming(p) || viewer?.isAdmin || viewer?.id === p.ownerId;
}

/** Listed products a buyer might weigh against this one: named alternatives first, then category peers. */
export async function comparableProducts(p: { id: string; alternatives: string[]; categories: { slug: string }[] }, take = 3) {
  const prisma = await db();
  const base = { ...active(), id: { not: p.id } };
  const named = p.alternatives.length
    ? await prisma.product.findMany({
        where: { ...base, name: { in: p.alternatives, mode: "insensitive" } },
        include: cardInclude,
        take,
      })
    : [];
  if (named.length >= take) return named;
  const peers = await prisma.product.findMany({
    where: {
      ...base,
      id: { notIn: [p.id, ...named.map((n) => n.id)] },
      categories: { some: { slug: { in: p.categories.map((c) => c.slug) } } },
    },
    include: cardInclude,
    orderBy: ORDER.visibility,
    take: take - named.length,
  });
  return [...named, ...peers];
}

export async function votedIds(userId: string | undefined, productIds: string[]) {
  if (!userId || !productIds.length) return new Set<string>();
  const prisma = await db();
  const rows = await prisma.vote.findMany({
    where: { userId, productId: { in: productIds } },
    select: { productId: true },
  });
  return new Set(rows.map((r) => r.productId));
}

export async function recentUpdates(take: number, skip = 0) {
  const prisma = await db();
  return prisma.makerUpdate.findMany({
    where: { product: visible() },
    orderBy: { createdAt: "desc" },
    take,
    skip,
    include: {
      product: { select: { slug: true, name: true, logoUrl: true, mrrCents: true, mrrCurrency: true } },
      author: { select: { name: true, handle: true, image: true } },
    },
  });
}

export const getCategories = cache(async () => {
  const prisma = await db();
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: { where: active() } } } },
  });
});

export async function topMakers(take: number) {
  const prisma = await db();
  return prisma.user.findMany({
    where: { peerPoints: { gt: 0 } },
    orderBy: [{ peerPoints: "desc" }, { createdAt: "asc" }],
    take,
    select: {
      id: true,
      name: true,
      handle: true,
      image: true,
      headline: true,
      peerPoints: true,
      _count: { select: { products: { where: visible() }, reviews: true } },
    },
  });
}

export const getMaker = cache(async (handle: string) => {
  const prisma = await db();
  return prisma.user.findUnique({
    where: { handle },
    select: {
      id: true, name: true, handle: true, image: true, headline: true, bio: true, website: true,
      peerPoints: true, createdAt: true,
      products: { where: visible(), include: cardInclude, orderBy: { launchAt: "desc" } },
      updates: {
        where: { product: visible() },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { product: { select: { slug: true, name: true } } },
      },
      reviews: {
        where: { product: visible() },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { product: { select: { slug: true, name: true } }, _count: { select: { helpful: true } } },
      },
    },
  });
});

/** Live products few people have opened yet. Everyone gets this spot, whatever audience they bring. */
export async function leastSeen(take: number) {
  const prisma = await db();
  const since = new Date(Date.now() - 60 * 86_400_000);
  return prisma.product.findMany({
    where: { ...active(), launchAt: { gte: since, lte: new Date() } },
    include: cardInclude,
    orderBy: [{ viewCount: "asc" }, { launchAt: "asc" }],
    take,
  });
}

export async function upcomingProducts() {
  const prisma = await db();
  return prisma.product.findMany({
    where: { hidden: false, teaser: true, launchAt: { gt: new Date() } },
    include: { ...cardInclude, _count: { select: { follows: true } } },
    orderBy: { launchAt: "asc" },
    take: 100,
  });
}

/** Reads up to 1,000 of the most active products into memory. Move the text match into SQL when the directory outgrows that. */
export async function findMatches(need: Need) {
  const prisma = await db();
  const products = await prisma.product.findMany({ where: active(), include: cardInclude, orderBy: ORDER.visibility, take: 1000 });
  return { considered: products.length, ...matchProducts(products, need) };
}

export async function followedIds(userId: string | undefined, productIds: string[]) {
  if (!userId || !productIds.length) return new Set<string>();
  const prisma = await db();
  const rows = await prisma.follow.findMany({ where: { userId, productId: { in: productIds } }, select: { productId: true } });
  return new Set(rows.map((r) => r.productId));
}

export type FollowEvent = { id: string; at: Date; product: { slug: string; name: string }; title: string; body?: string };

/** What happened to the products someone follows, since they started following them. */
export async function followFeed(userId: string, take = 50): Promise<FollowEvent[]> {
  const prisma = await db();
  const follows = await prisma.follow.findMany({
    where: { userId, product: { hidden: false } },
    take: 500,
    orderBy: { createdAt: "desc" },
    include: { product: { select: { id: true, slug: true, name: true, tagline: true, launchAt: true, discontinuedAt: true, siteStatus: true, siteDownSince: true } } },
  });
  if (!follows.length) return [];
  const since = new Map(follows.map((f) => [f.productId, f.createdAt]));
  const oldest = follows[follows.length - 1].createdAt;
  const where = { productId: { in: [...since.keys()] }, createdAt: { gte: oldest } };
  const [updates, prices] = await Promise.all([
    prisma.makerUpdate.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.priceChange.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
  ]);
  const product = new Map(follows.map((f) => [f.productId, f.product]));
  const events: (FollowEvent & { productId: string })[] = [
    ...updates.map((u) => ({ id: u.id, productId: u.productId, at: u.createdAt, product: product.get(u.productId)!, title: u.title, body: u.body })),
    ...prices.map((c) => ({ id: c.id, productId: c.productId, at: c.createdAt, product: product.get(c.productId)!, title: `Price is now ${priceLabel(c)}` })),
    ...follows.flatMap(({ product: p }) => [
      ...(p.launchAt <= new Date() ? [{ id: `${p.id}-launch`, productId: p.id, at: p.launchAt, product: p, title: "Launched", body: p.tagline }] : []),
      ...(p.discontinuedAt ? [{ id: `${p.id}-closed`, productId: p.id, at: p.discontinuedAt, product: p, title: "Discontinued by the maker" }] : []),
      ...(p.siteStatus === "DOWN" && p.siteDownSince ? [{ id: `${p.id}-down`, productId: p.id, at: p.siteDownSince, product: p, title: "The website stopped answering" }] : []),
    ]),
  ];
  return events
    .filter((e) => e.at > since.get(e.productId)! && e.at <= new Date())
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, take);
}

/** People who run this site. Their own products carry a label, because this site ranks them. */
export const teamIds = cache(async () => {
  const emails = adminEmails();
  if (!emails.length) return new Set<string>();
  const prisma = await db();
  const rows = await prisma.user.findMany({ where: { email: { in: emails, mode: "insensitive" } }, select: { id: true } });
  return new Set(rows.map((r) => r.id));
});

/** Daily views, visits and upvotes for the maker's results page, oldest day first. */
export async function dailyResults(productId: string, days = 30) {
  const prisma = await db();
  const today = Math.floor(Date.now() / 86_400_000);
  const since = new Date((today - days + 1) * 86_400_000);
  const where = { productId, createdAt: { gte: since } };
  const [views, clicks, votes, follows] = await Promise.all([
    prisma.view.groupBy({ by: ["day"], where: { productId, day: { gte: since } }, _count: { _all: true } }),
    prisma.click.groupBy({ by: ["day"], where: { productId, day: { gte: since } }, _count: { _all: true } }),
    prisma.vote.count({ where }),
    prisma.follow.count({ where }),
  ]);
  const byDay = (rows: typeof views) => new Map(rows.map((r) => [Math.floor(r.day.getTime() / 86_400_000), r._count._all]));
  const [v, c] = [byDay(views), byDay(clicks)];
  const rows = Array.from({ length: days }, (_, i) => {
    const day = today - days + 1 + i;
    return { day: new Date(day * 86_400_000), views: v.get(day) ?? 0, visits: c.get(day) ?? 0 };
  });
  const sum = (key: "views" | "visits") => rows.reduce((n, r) => n + r[key], 0);
  return { rows, views: sum("views"), visits: sum("visits"), votes, follows };
}

export async function visitsSent(productId: string, days = 30) {
  const prisma = await db();
  return prisma.click.count({ where: { productId, day: { gte: new Date(Date.now() - days * 86_400_000) } } });
}

export async function followedProducts(userId: string) {
  const prisma = await db();
  return prisma.product.findMany({
    where: { hidden: false, follows: { some: { userId } } },
    select: { id: true, slug: true, name: true, logoUrl: true },
    orderBy: { name: "asc" },
    take: 500,
  });
}
