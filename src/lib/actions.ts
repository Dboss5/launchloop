"use server";

import { refresh, revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { getViewer, type Viewer } from "./auth";
import { draftFromUrl, type Draft } from "./autofill";
import { isDemo } from "./config";
import { db } from "./db";
import { checkProduct } from "./checks";
import { MrrError, readStripeMrr } from "./mrr";
import { award, POINT_RULES, revoke } from "./points";
import { siteProvesOwner } from "./ownership";
import { getCategories, isLive, isUpcoming } from "./queries";
import { withinLimit } from "./rate-limit";
import { recountReviews, refreshVisibility } from "./ranking";
import { FetchError } from "./safe-fetch";
import { uniqueSlug } from "./slug";
import { answerInput, commentInput, correctionInput, fieldErrors, productInput, profileInput, reasonInput, reviewInput, updateInput, type FieldErrors, type ProductInput } from "./validation";
import { mediaType } from "./video";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string; fields?: FieldErrors };
const fail = (error: string, fields?: FieldErrors) => ({ ok: false as const, error, fields });

const SIGN_IN = "Sign in to do that.";
const SLOW_DOWN = "You're going a little fast. Try again in a few minutes.";
const NOT_FOUND = "That product isn't available any more.";

async function member(action: string, max: number, windowSeconds = 3600): Promise<{ viewer: Viewer } | { error: string }> {
  const viewer = await getViewer();
  if (!viewer) return { error: SIGN_IN };
  if (!(await withinLimit(`${action}:${viewer.id}`, max, windowSeconds))) return { error: SLOW_DOWN };
  return { viewer };
}

async function liveProduct(id: string) {
  const prisma = await db();
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, slug: true, ownerId: true, hidden: true, launchAt: true } });
  return product && isLive(product) ? product : null;
}

async function ownedProduct(id: string, viewer: Viewer) {
  const prisma = await db();
  return prisma.product.findFirst({ where: { id, ownerId: viewer.id }, select: { id: true, slug: true, launchAt: true, hidden: true } });
}

/** Sets the vote to an explicit state, so a double click or a retry can't flip it back. */
export async function setVote(productId: string, on: boolean): Promise<Result<{ voted: boolean; count: number }>> {
  const m = await member("vote", 200);
  if ("error" in m) return fail(m.error);
  const product = await liveProduct(String(productId));
  if (!product) return fail(NOT_FOUND);
  if (product.ownerId === m.viewer.id) return fail("You can't upvote your own product.");

  const prisma = await db();
  const key = { userId: m.viewer.id, productId: product.id };
  const count = await prisma.$transaction(async (tx) => {
    const changed = on
      ? (await tx.vote.createMany({ data: [key], skipDuplicates: true })).count
      : -(await tx.vote.deleteMany({ where: key })).count;
    const { voteCount } = await tx.product.update({
      where: { id: product.id },
      data: { voteCount: { increment: changed } },
      select: { voteCount: true },
    });
    if (changed) await refreshVisibility(tx, product.id);
    return voteCount;
  });
  refresh();
  return { ok: true, voted: Boolean(on), count };
}

export async function addComment(input: unknown): Promise<Result> {
  const parsed = commentInput.safeParse(input);
  if (!parsed.success) return fail(Object.values(fieldErrors(parsed.error))[0]);
  const m = await member("comment", 40);
  if ("error" in m) return fail(m.error);
  const { productId, parentId, body } = parsed.data;
  const product = await liveProduct(productId);
  if (!product) return fail(NOT_FOUND);

  const prisma = await db();
  if (parentId && !(await prisma.comment.findFirst({ where: { id: parentId, productId, deletedAt: null } }))) {
    return fail("The comment you're replying to was removed.");
  }
  await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({ data: { productId, parentId, body, userId: m.viewer.id } });
    await tx.product.update({ where: { id: productId }, data: { commentCount: { increment: 1 } } });
    if (product.ownerId !== m.viewer.id && body.length >= POINT_RULES.comment.minLength) {
      await award(tx, m.viewer.id, "comment", comment.id);
    }
    await refreshVisibility(tx, productId);
  });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function deleteComment(id: string): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGN_IN);
  const prisma = await db();
  const comment = await prisma.comment.findUnique({ where: { id: String(id) }, include: { product: { select: { slug: true } } } });
  if (!comment || comment.deletedAt || (comment.userId !== viewer.id && !viewer.isAdmin)) return fail("You can't remove that comment.");
  await prisma.$transaction(async (tx) => {
    // Kept as an empty placeholder so the replies under it still make sense.
    const { count } = await tx.comment.updateMany({ where: { id: comment.id, deletedAt: null }, data: { deletedAt: new Date(), body: "" } });
    if (!count) return;
    await tx.product.update({ where: { id: comment.productId }, data: { commentCount: { decrement: 1 } } });
    await revoke(tx, comment.userId, "comment", comment.id);
    await refreshVisibility(tx, comment.productId);
  });
  revalidatePath(`/products/${comment.product.slug}`);
  return { ok: true };
}

export async function saveReview(input: unknown): Promise<Result<{ points: number }>> {
  const parsed = reviewInput.safeParse(input);
  if (!parsed.success) return fail(Object.values(fieldErrors(parsed.error))[0]);
  const m = await member("review", 20);
  if ("error" in m) return fail(m.error);
  const { productId, rating, body, basis, incentivised } = parsed.data;
  const product = await liveProduct(productId);
  if (!product) return fail(NOT_FOUND);
  if (product.ownerId === m.viewer.id) return fail("You can't review your own product.");

  const prisma = await db();
  const key = { userId: m.viewer.id, productId };
  const points = await prisma.$transaction(async (tx) => {
    await tx.review.upsert({ where: { userId_productId: key }, create: { ...key, rating, body, basis, incentivised }, update: { rating, body, basis, incentivised } });
    await recountReviews(tx, productId);
    await refreshVisibility(tx, productId);
    return body.length >= POINT_RULES.review.minLength ? award(tx, m.viewer.id, "review", productId) : 0;
  });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true, points };
}

export async function setHelpful(reviewId: string, on: boolean): Promise<Result> {
  const m = await member("helpful", 100);
  if ("error" in m) return fail(m.error);
  const prisma = await db();
  const review = await prisma.review.findUnique({ where: { id: String(reviewId) } });
  if (!review) return fail("That review was removed.");
  if (review.userId === m.viewer.id) return fail("You can't mark your own review helpful.");
  const key = { reviewId: review.id, userId: m.viewer.id };
  const ref = `${review.id}:${m.viewer.id}`;
  await prisma.$transaction(async (tx) => {
    if (on) {
      const { count } = await tx.reviewHelpful.createMany({ data: [key], skipDuplicates: true });
      if (count) await award(tx, review.userId, "helpful", ref);
    } else {
      const { count } = await tx.reviewHelpful.deleteMany({ where: key });
      if (count) await revoke(tx, review.userId, "helpful", ref);
    }
  });
  refresh();
  return { ok: true };
}

export async function postUpdate(input: unknown): Promise<Result> {
  const parsed = updateInput.safeParse(input);
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error));
  const m = await member("update", 20, 86_400);
  if ("error" in m) return fail(m.error);
  const product = await ownedProduct(parsed.data.productId, m.viewer);
  if (!product) return fail("Only the maker can post updates.");
  const prisma = await db();
  await prisma.$transaction(async (tx) => {
    const update = await tx.makerUpdate.create({ data: { ...parsed.data, authorId: m.viewer.id } });
    await award(tx, m.viewer.id, "update", update.id);
    await refreshVisibility(tx, product.id);
  });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function analyzeUrl(url: string): Promise<Result<{ draft: Draft; usedAi: boolean }>> {
  const parsed = productInput.shape.url.safeParse(url);
  if (!parsed.success) return fail("Enter a full address, starting with https://");
  const m = await member("analyze", 15);
  if ("error" in m) return fail(m.error);
  try {
    return { ok: true, ...(await draftFromUrl(parsed.data, await getCategories())) };
  } catch (error) {
    if (error instanceof FetchError) return fail(`${error.message} You can fill in the details yourself.`);
    throw error;
  }
}

function listingUrl(url: string) {
  const u = new URL(url);
  u.hash = "";
  return u.href;
}

export async function saveProduct(input: ProductInput, id?: string): Promise<Result<{ slug: string }>> {
  const parsed = productInput.safeParse(input);
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error));
  const m = await member("product", 30, 86_400);
  if ("error" in m) return fail(m.error);
  const { categories, media, launchAt, startingPrice, url, ...fields } = parsed.data;
  const prisma = await db();

  const now = new Date();
  // Today means now. A later date goes live at midnight UTC, when that day's board opens.
  const launch = launchAt && new Date(`${launchAt}T00:00:00Z`) > now ? new Date(`${launchAt}T00:00:00Z`) : now;
  if (launch.getTime() - now.getTime() > 90 * 86_400_000) return fail("Check the highlighted fields.", { launchAt: "Pick a day in the next 90 days." });

  const slugs = await prisma.category.findMany({ where: { slug: { in: categories } }, select: { id: true } });
  if (!slugs.length) return fail("Check the highlighted fields.", { categories: "Pick at least one category." });
  const data = {
    ...fields,
    detailsConfirmedAt: now,
    url: listingUrl(url),
    startingPriceCents: startingPrice === null ? null : Math.round(startingPrice * 100),
  };
  const mediaRows = [...new Set(media)].map((m, position) => ({
    url: m, position, type: mediaType(m), alt: `${fields.name}, ${mediaType(m) === "VIDEO" ? "video" : "screenshot"} ${position + 1}`,
  }));
  const clash = await prisma.product.findFirst({ where: { url: data.url, ...(id && { id: { not: id } }) }, select: { id: true } });
  if (clash) return fail("Check the highlighted fields.", { url: "This product is already listed." });

  if (id) {
    const owned = await ownedProduct(id, m.viewer);
    if (!owned) return fail("Only the maker can edit this product.");
    const upcoming = owned.launchAt > now;
    const before = await prisma.product.findUniqueOrThrow({ where: { id }, select: { url: true, pricingUrl: true, pricingModel: true, startingPriceCents: true } });
    const priceMoved = before.pricingModel !== data.pricingModel || before.startingPriceCents !== data.startingPriceCents;
    const siteMoved = before.url !== data.url;
    const hostMoved = new URL(before.url).hostname !== new URL(data.url).hostname;
    await prisma.product.update({
      where: { id },
      data: {
        ...data,
        // A result only vouches for what was there when we looked.
        ...((priceMoved || siteMoved || before.pricingUrl !== data.pricingUrl) && { priceCheck: null, priceCheckedAt: null, siteCheckedAt: null }),
        ...(siteMoved && { siteStatus: "UNKNOWN", siteFailures: 0, siteDownSince: null }),
        ...(hostMoved && { ownerProvenAt: null }),
        ...(priceMoved && { prices: { create: { pricingModel: data.pricingModel, startingPriceCents: data.startingPriceCents } } }),
        // A launch date can move only until it arrives. No relaunching for a second day on the board.
        ...(upcoming && { launchAt: launch }),
        categories: { set: slugs },
        media: { deleteMany: {}, create: mediaRows },
      },
    });
    revalidatePath(`/products/${owned.slug}`);
    return { ok: true, slug: owned.slug };
  }

  const slug = await uniqueSlug(fields.name, async (s) => Boolean(await prisma.product.findUnique({ where: { slug: s } })), "product");
  await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: { ...data, slug, launchAt: launch, ownerId: m.viewer.id, categories: { connect: slugs }, media: { create: mediaRows }, prices: { create: { pricingModel: data.pricingModel, startingPriceCents: data.startingPriceCents } } },
    });
    await award(tx, m.viewer.id, "launch", product.id);
  });
  revalidatePath("/");
  return { ok: true, slug };
}

export async function verifyMrr(productId: string, key: string): Promise<Result> {
  const m = await member("mrr", 10);
  if ("error" in m) return fail(m.error);
  const product = await ownedProduct(String(productId), m.viewer);
  if (!product) return fail("Only the maker can verify revenue.");
  try {
    const { cents, currency } = await readStripeMrr(String(key).trim());
    const prisma = await db();
    await prisma.product.update({ where: { id: product.id }, data: { mrrCents: cents, mrrCurrency: currency, mrrVerifiedAt: new Date() } });
  } catch (error) {
    if (error instanceof MrrError) return fail(error.message);
    return fail("Stripe didn't answer. Try again in a minute.");
  }
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function removeMrr(productId: string): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer) return fail(SIGN_IN);
  const product = await ownedProduct(String(productId), viewer);
  if (!product) return fail("Only the maker can change this.");
  const prisma = await db();
  await prisma.product.update({ where: { id: product.id }, data: { mrrCents: null, mrrCurrency: null, mrrVerifiedAt: null } });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function saveProfile(input: unknown): Promise<Result<{ handle: string }>> {
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error));
  const m = await member("profile", 30);
  if ("error" in m) return fail(m.error);
  const prisma = await db();
  const { headline, bio, website, name } = parsed.data;
  const data: Prisma.UserUpdateInput = { name, headline: headline || null, bio: bio || null, website: website || null };
  await prisma.user.update({ where: { id: m.viewer.id }, data });
  revalidatePath(`/makers/${m.viewer.handle}`);
  return { ok: true, handle: m.viewer.handle };
}

/** Moderation. Admins are listed in ADMIN_EMAILS. The maker always gets the reason and can answer it. */
export async function setHidden(productId: string, hidden: boolean, reason = ""): Promise<Result> {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return fail("Only admins can do that.");
  const parsed = hidden ? reasonInput.safeParse(reason) : null;
  if (parsed && !parsed.success) return fail(`Give the maker a reason. ${parsed.error.issues[0].message}`);
  const prisma = await db();
  const { slug } = await prisma.product.update({
    where: { id: String(productId) },
    data: { hidden: Boolean(hidden), hiddenReason: parsed?.data ?? null, appeal: null },
  });
  revalidatePath(`/products/${slug}`);
  return { ok: true };
}

export async function appealHidden(productId: string, message: string): Promise<Result> {
  const parsed = reasonInput.safeParse(message);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const m = await member("appeal", 5, 86_400);
  if ("error" in m) return fail(m.error);
  const product = await ownedProduct(String(productId), m.viewer);
  if (!product?.hidden) return fail("Only the maker of a hidden listing can appeal.");
  const prisma = await db();
  await prisma.product.update({ where: { id: product.id }, data: { appeal: parsed.data } });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function setFollow(productId: string, on: boolean): Promise<Result> {
  const m = await member("follow", 200);
  if ("error" in m) return fail(m.error);
  const prisma = await db();
  const product = await prisma.product.findUnique({ where: { id: String(productId) }, select: { id: true, hidden: true, launchAt: true, teaser: true } });
  if (!product || !(isLive(product) || isUpcoming(product))) return fail(NOT_FOUND);
  const key = { userId: m.viewer.id, productId: product.id };
  if (on) await prisma.follow.createMany({ data: [key], skipDuplicates: true });
  else await prisma.follow.deleteMany({ where: key });
  refresh();
  return { ok: true };
}

export async function markFollowingSeen() {
  const viewer = await getViewer();
  if (!viewer) return;
  const prisma = await db();
  await prisma.user.update({ where: { id: viewer.id }, data: { followingSeenAt: new Date() } });
}

export async function suggestCorrection(input: unknown): Promise<Result> {
  const parsed = correctionInput.safeParse(input);
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error));
  const m = await member("correction", 10, 86_400);
  if ("error" in m) return fail(m.error);
  const product = await liveProduct(parsed.data.productId);
  if (!product) return fail(NOT_FOUND);
  if (product.ownerId === m.viewer.id) return fail("This is your listing. Edit it instead.");
  const prisma = await db();
  await prisma.correction.create({ data: { ...parsed.data, userId: m.viewer.id } });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function answerCorrection(input: unknown): Promise<Result> {
  const parsed = answerInput.safeParse(input);
  if (!parsed.success) return fail(Object.values(fieldErrors(parsed.error))[0]);
  const m = await member("answer", 60);
  if ("error" in m) return fail(m.error);
  const { id, accept, response } = parsed.data;
  const prisma = await db();
  const correction = await prisma.correction.findFirst({ where: { id, status: "OPEN", product: { ownerId: m.viewer.id } }, include: { product: { select: { slug: true } } } });
  if (!correction) return fail("That report was already answered.");
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.correction.updateMany({
      where: { id, status: "OPEN" },
      data: { status: accept ? "ACCEPTED" : "DECLINED", response: response || null, resolvedAt: new Date() },
    });
    if (count && accept) await award(tx, correction.userId, "correction", id);
  });
  revalidatePath(`/products/${correction.product.slug}`);
  return { ok: true };
}

export async function replyToReview(reviewId: string, reply: string): Promise<Result> {
  const parsed = reasonInput.safeParse(reply);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const m = await member("reply", 40);
  if ("error" in m) return fail(m.error);
  const prisma = await db();
  const review = await prisma.review.findFirst({ where: { id: String(reviewId), product: { ownerId: m.viewer.id } }, include: { product: { select: { slug: true } } } });
  if (!review) return fail("Only the maker can answer a review.");
  // Raw SQL leaves updatedAt alone: a maker's reply must not make an old review count as new.
  await prisma.$executeRaw`UPDATE "Review" SET "reply" = ${parsed.data}, "repliedAt" = NOW() AT TIME ZONE 'UTC' WHERE "id" = ${review.id}`;
  revalidatePath(`/products/${review.product.slug}`);
  return { ok: true };
}

export async function confirmDetails(productId: string): Promise<Result> {
  const m = await member("confirm", 20);
  if ("error" in m) return fail(m.error);
  const product = await ownedProduct(String(productId), m.viewer);
  if (!product) return fail("Only the maker can confirm the details.");
  const prisma = await db();
  await prisma.product.update({ where: { id: product.id }, data: { detailsConfirmedAt: new Date() } });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

export async function setDiscontinued(productId: string, on: boolean): Promise<Result> {
  const m = await member("discontinue", 10);
  if ("error" in m) return fail(m.error);
  const product = await ownedProduct(String(productId), m.viewer);
  if (!product) return fail("Only the maker can close this listing.");
  const prisma = await db();
  await prisma.product.update({ where: { id: product.id }, data: { discontinuedAt: on ? new Date() : null } });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true };
}

/** Lets a maker have their site visited now rather than wait for the daily round. */
export async function checkNow(productId: string): Promise<Result<{ up: boolean; proven: boolean }>> {
  const m = await member("check", 10);
  if ("error" in m) return fail(m.error);
  const owned = await ownedProduct(String(productId), m.viewer);
  if (!owned) return fail("Only the maker can ask for a check.");
  if (isDemo) return fail("Demo products have no real website to check.");
  const prisma = await db();
  const product = await prisma.product.findUniqueOrThrow({ where: { id: owned.id } });
  const [{ up }, proven] = await Promise.all([checkProduct(prisma, product), siteProvesOwner(product)]);
  if (proven) await prisma.product.updateMany({ where: { id: product.id, url: product.url }, data: { ownerProvenAt: new Date() } });
  revalidatePath(`/products/${product.slug}`);
  return { ok: true, up, proven };
}
