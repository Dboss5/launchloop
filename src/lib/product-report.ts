import "server-only";
import { publicProduct } from "./public-api";
import { comparableProducts, getProduct, isLive } from "./queries";

/** Everything public about one live listing, or null. */
export async function productReport(slug: string) {
  const p = await getProduct(slug);
  if (!p || !isLive(p)) return null;
  const peers = await comparableProducts(p, 5);
  return {
    ...publicProduct(p),
    media: p.media.map((m) => ({ type: m.type.toLowerCase(), url: m.url })),
    updates: p.updates.map((u) => ({ kind: u.kind.toLowerCase(), title: u.title, body: u.body, posted_at: u.createdAt.toISOString() })),
    reviews: p.reviews.slice(0, 20).map((r) => ({ rating: r.rating, body: r.body, author: r.user.name, posted_at: r.createdAt.toISOString() })),
    comparable_products: peers.map(publicProduct),
  };
}
