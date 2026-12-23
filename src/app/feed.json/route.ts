import { absoluteUrl, isDemo, site } from "@/lib/config";
import { API_HEADERS, publicProduct } from "@/lib/public-api";
import { searchProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const { items } = await searchProducts({ sort: "newest", take: 50 });
  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: site.name,
    description: isDemo ? "Demo data. Every product here is fictional." : site.description,
    home_page_url: site.url,
    feed_url: absoluteUrl("/feed.json"),
    language: "en",
    items: items.map((p) => ({
      id: absoluteUrl(`/products/${p.slug}`),
      url: absoluteUrl(`/products/${p.slug}`),
      external_url: p.url,
      title: p.name,
      summary: p.tagline,
      content_text: p.description,
      date_published: p.launchAt.toISOString(),
      date_modified: p.updatedAt.toISOString(),
      authors: [{ name: p.owner.name ?? p.owner.handle, url: absoluteUrl(`/makers/${p.owner.handle}`) }],
      tags: p.categories.map((c) => c.name),
      _product: publicProduct(p),
    })),
  };
  return new Response(JSON.stringify(feed), { headers: { ...API_HEADERS, "content-type": "application/feed+json; charset=utf-8" } });
}
