import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { CATEGORIES } from "../categories";
import { POINT_RULES, type PointKind } from "../points";
import { refreshVisibility } from "../ranking";
import { MAKERS, PRODUCTS, REVIEWER_NAMES } from "./products";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export async function seedCategories(prisma: PrismaClient) {
  await prisma.category.createMany({
    data: CATEGORIES.map(([slug, name, description]) => ({ slug, name, description })),
    skipDuplicates: true,
  });
}

/** Repeatable noise, so every demo instance shows the same shape of activity. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

export async function seedDemo(prisma: PrismaClient) {
  await seedCategories(prisma);
  const now = Date.now();
  const midnight = Math.floor(now / DAY) * DAY;
  const next = random(7);

  const reviewers = REVIEWER_NAMES.map((name, i) => ({ id: `u-r${i}`, name, handle: name.toLowerCase().replace(/ /g, "-"), headline: null }));
  const voters = Array.from({ length: 240 }, (_, i) => ({ id: `u-v${i}`, name: `Demo Voter ${i + 1}`, handle: `demo-voter-${i + 1}`, headline: null }));
  const makers = MAKERS.map(([id, name, handle, headline]) => ({ id, name, handle, headline }));
  await prisma.user.createMany({ data: [...makers, ...reviewers, ...voters].map((u) => ({ ...u, createdAt: new Date(now - 90 * DAY) })) });

  const media: Prisma.MediaCreateManyInput[] = [];
  const votes: Prisma.VoteCreateManyInput[] = [];
  const clicks: Prisma.ClickCreateManyInput[] = [];
  const updates: Prisma.MakerUpdateCreateManyInput[] = [];
  const reviews: Prisma.ReviewCreateManyInput[] = [];
  const helpful: Prisma.ReviewHelpfulCreateManyInput[] = [];
  const comments: Prisma.CommentCreateManyInput[] = [];
  const events: Prisma.PointEventCreateManyInput[] = [];
  const earn = (userId: string, kind: PointKind, refId: string, at: Date) =>
    events.push({ userId, kind, refId, points: POINT_RULES[kind].points, createdAt: at });

  for (const [index, p] of PRODUCTS.entries()) {
    // "Today" products must stay on today's UTC board even when the demo starts just after midnight.
    const launched = p.age < 24 ? midnight + Math.min(5 * 60_000 * (index + 1), (now - midnight) / 2) : midnight - Math.ceil(p.age / 24) * DAY + 8 * HOUR;
    const span = now - launched;
    const at = (fraction: number) => new Date(launched + span * Math.min(0.999, fraction));
    const id = `p-${p.slug}`;
    earn(p.owner, "launch", id, at(0));

    const voterIds = voters.map((v) => v.id).sort(() => next() - 0.5).slice(0, p.votes);
    // Most upvotes land early, with a long tail afterwards.
    voterIds.forEach((userId) => votes.push({ userId, productId: id, createdAt: at(next() ** (span > 2 * DAY ? 3 : 1)) }));
    for (let i = 0; i < p.clicks; i++) {
      const when = at(next() ** 1.5);
      clicks.push({ productId: id, visitor: `demo-${i}`, day: when, createdAt: when });
    }
    [1, 2].forEach((shot, position) =>
      media.push({ productId: id, type: "IMAGE", url: `/demo/${p.slug}-${shot}.svg`, alt: `${p.name} ${p.mock} view, illustration ${shot}`, position }),
    );
    p.updates.forEach(([kind, daysAgo, title, body], i) => {
      const createdAt = new Date(Math.max(launched, now - daysAgo * DAY));
      updates.push({ id: `${id}-u${i}`, productId: id, authorId: p.owner, kind, title, body, createdAt });
      earn(p.owner, "update", `${id}-u${i}`, createdAt);
    });
    p.reviews.forEach(([rating, body], i) => {
      const user = reviewers[(index * 3 + i) % reviewers.length];
      const createdAt = at(0.4 + 0.2 * i);
      reviews.push({ id: `${id}-r${i}`, productId: id, userId: user.id, rating, body, createdAt });
      if (body.length >= POINT_RULES.review.minLength) earn(user.id, "review", id, createdAt);
      voterIds.slice(0, 1 + ((index + i) % 5)).forEach((userId) => {
        helpful.push({ reviewId: `${id}-r${i}`, userId });
        earn(user.id, "helpful", `${id}-r${i}:${userId}`, createdAt);
      });
    });
    let n = 0;
    const walk = (thread: (typeof p.talk)[number], parentId: string | null, depth: number) => {
      const commentId = `${id}-c${n}`;
      const userId = thread.by === "maker" ? p.owner : reviewers[(index * 5 + n + 4) % reviewers.length].id;
      comments.push({ id: commentId, productId: id, userId, parentId, body: thread.body, createdAt: at(0.2 + n * 0.08) });
      if (thread.by !== "maker" && thread.body.length >= POINT_RULES.comment.minLength) earn(userId, "comment", commentId, at(0.5));
      n++;
      thread.replies?.forEach((reply) => walk(reply, commentId, depth + 1));
    };
    p.talk.forEach((thread) => walk(thread, null, 0));

    await prisma.product.create({
      data: {
        id, slug: p.slug, name: p.name, tagline: p.tagline, description: p.description,
        url: `https://example.com/${p.slug}`, logoUrl: `/demo/${p.slug}.svg`, pricingModel: p.pricing,
        startingPriceCents: p.price ? p.price * 100 : null,
        platforms: p.platforms, useCases: p.useCases, audiences: p.audiences, alternatives: p.alternatives,
        launchAt: at(0), createdAt: at(0), ownerId: p.owner,
        voteCount: p.votes, clickCount: p.clicks, commentCount: n,
        reviewCount: p.reviews.length, ratingSum: p.reviews.reduce((sum, [rating]) => sum + rating, 0),
        ...(p.mrr && { mrrCents: p.mrr, mrrCurrency: "usd", mrrVerifiedAt: new Date(now - 2 * DAY) }),
        categories: { connect: p.categories.map((slug) => ({ slug })) },
      },
    });
  }

  await prisma.media.createMany({ data: media });
  await prisma.vote.createMany({ data: votes });
  await prisma.click.createMany({ data: clicks });
  await prisma.makerUpdate.createMany({ data: updates });
  await prisma.review.createMany({ data: reviews });
  await prisma.reviewHelpful.createMany({ data: helpful });
  await prisma.comment.createMany({ data: comments });
  await prisma.pointEvent.createMany({ data: events });
  await prisma.$executeRaw`UPDATE "User" u SET "peerPoints" = COALESCE((SELECT SUM("points") FROM "PointEvent" e WHERE e."userId" = u."id"), 0)`;
  await refreshVisibility(prisma);
}
