import "server-only";
import { priceLabel } from "./format";
import { publicProduct } from "./public-api";
import { comparableProducts, getProduct, isLive } from "./queries";
import { reviewCounts } from "./scoring";

/** Everything public about one live listing, or null. */
export async function productReport(slug: string) {
  const p = await getProduct(slug);
  if (!p || !isLive(p)) return null;
  const peers = await comparableProducts(p, 5);
  return {
    ...publicProduct(p),
    media: p.media.map((m) => ({ type: m.type.toLowerCase(), url: m.url })),
    updates: p.updates.map((u) => ({ kind: u.kind.toLowerCase(), title: u.title, body: u.body, posted_at: u.createdAt.toISOString() })),
    reviews: p.reviews.slice(0, 20).map((r) => ({ rating: r.rating, body: r.body, used_as: r.basis?.toLowerCase() ?? null, offered_something: r.incentivised, counts_toward_rating: reviewCounts(r), maker_reply: r.reply, author: r.user.name, posted_at: r.createdAt.toISOString() })),
    price_history: p.prices.map((c) => ({ price: priceLabel(c), from: c.createdAt.toISOString() })),
    corrections: p.corrections.map((c) => ({ field: c.field, report: c.suggestion, source_url: c.sourceUrl, status: c.status.toLowerCase(), maker_response: c.response, reported_at: c.createdAt.toISOString() })),
    comparable_products: peers.map(publicProduct),
  };
}
