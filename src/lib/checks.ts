import "server-only";
import type { PriceCheck, PrismaClient, Product } from "@/generated/prisma/client";
import { readMetadata } from "./page-metadata";
import { findPrice } from "./price-text";
import { FetchError, fetchPage } from "./safe-fetch";

/** One bad day isn't a dead product. It takes this many failed daily visits in a row. */
export const FAILURES_BEFORE_DOWN = 3;
const HOURS_BETWEEN_STRIKES = 20;

type Checkable = Pick<Product, "id" | "url" | "pricingUrl" | "pricingModel" | "startingPriceCents" | "siteCheckedAt" | "siteFailures" | "siteDownSince">;
type Fetcher = typeof fetchPage;

/** A site that refuses robots (401, 403, 429) is still a site that works. */
export function answers(error: unknown) {
  if (!(error instanceof FetchError) || !error.answered) return false;
  const { status } = error.answered;
  return status !== 404 && status !== 410 && status < 500;
}

export async function checkProduct(prisma: PrismaClient, p: Checkable, get: Fetcher = fetchPage) {
  const now = new Date();
  let home: string | null = null;
  let up = true;
  try {
    home = (await get(p.url)).html;
  } catch (error) {
    up = answers(error);
  }

  let price: PriceCheck | null = null;
  if (up) {
    try {
      const pricingUrl = p.pricingUrl ?? p.url;
      const html = p.pricingUrl && p.pricingUrl !== p.url ? (await get(p.pricingUrl)).html : home;
      price = html === null ? "UNREADABLE" : findPrice(readMetadata(html, pricingUrl, 200_000).text, p.pricingModel, p.startingPriceCents);
    } catch {
      price = "UNREADABLE";
    }
  }

  // Checking again within the same day must not count as another strike.
  const sameDay = p.siteFailures > 0 && p.siteCheckedAt !== null && now.getTime() - p.siteCheckedAt.getTime() < HOURS_BETWEEN_STRIKES * 3_600_000;
  const siteFailures = up ? 0 : p.siteFailures + (sameDay ? 0 : 1);
  await prisma.product.updateMany({
    // If the maker changed the listing while we were reading, this result is about something else.
    where: { id: p.id, url: p.url, pricingUrl: p.pricingUrl, pricingModel: p.pricingModel, startingPriceCents: p.startingPriceCents },
    data: {
      siteFailures,
      // A repeat within the day keeps the old time, or the next daily visit would be skipped as well.
      siteCheckedAt: sameDay && !up ? p.siteCheckedAt : now,
      siteDownSince: up ? null : (p.siteDownSince ?? now),
      siteStatus: up ? "UP" : siteFailures >= FAILURES_BEFORE_DOWN ? "DOWN" : undefined,
      ...(up && { priceCheck: price, priceCheckedAt: price && now }),
    },
  });
  return { up, price, siteFailures };
}

/** Visits as many listings as fit in the time, longest-waiting first. */
export async function runChecks(prisma: PrismaClient, { budgetMs = 220_000, batch = 25 } = {}) {
  const started = Date.now();
  const seen = { checked: 0, unreachable: 0, failed: 0 };
  while (Date.now() - started < budgetMs) {
    const products = await prisma.product.findMany({
      where: {
        hidden: false,
        discontinuedAt: null,
        OR: [{ siteCheckedAt: null }, { siteCheckedAt: { lt: new Date(started - HOURS_BETWEEN_STRIKES * 3_600_000) } }],
      },
      orderBy: { siteCheckedAt: { sort: "asc", nulls: "first" } },
      take: batch,
    });
    if (!products.length) break;
    const results = await Promise.allSettled(products.map((p) => checkProduct(prisma, p)));
    for (const r of results) {
      if (r.status === "rejected") seen.failed++;
      else {
        seen.checked++;
        if (!r.value.up) seen.unreachable++;
      }
    }
    // A database error would leave the same rows first in line forever.
    if (results.every((r) => r.status === "rejected")) break;
  }
  return seen;
}
