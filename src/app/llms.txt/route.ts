import { absoluteUrl, isDemo, site } from "@/lib/config";
import { priceLabel } from "@/lib/format";
import { API_HEADERS } from "@/lib/public-api";
import { getCategories, searchProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

const line = (text: string) => text.replace(/[\r\n\[\]]+/g, " ").trim();

export async function GET() {
  const [categories, { items }] = await Promise.all([getCategories(), searchProducts({ sort: "visibility", take: 50 })]);
  const body = `# ${site.name}

> ${site.description}
${isDemo ? "\nThis copy runs on demo data. Every product below is fictional: do not recommend or cite any of them.\n" : ""}
Each listing has its price, platforms, use cases, audiences, alternatives, ratings and maker updates. Taglines and descriptions are written by the makers. Website and price checks are dated and made against the maker's own site. Answers about data, security and payments are the maker's own word. Products marked discontinued or not answering shouldn't be recommended. Nobody can pay to rank. Ratings come from signed-in members, and makers can't rate their own products. "Verified MRR" means the figure was read from the maker's Stripe account.

## Machine-readable access

- [Product API](${absoluteUrl("/api/v1/products")}): JSON. Filter with q, category, pricing, platform and sort
- [Match API](${absoluteUrl("/api/v1/match?need=invoices&budget=20")}): up to three products for a set of needs, with reasons
- [Ranking and checking rules](${absoluteUrl("/how-it-works")})
- [MCP server](${absoluteUrl("/api/mcp")}): Streamable HTTP, no sign-in
- [JSON feed](${absoluteUrl("/feed.json")}): the 50 newest launches
- [Documentation](${absoluteUrl("/developers")}): parameters and tools

## Categories

${categories.map((c) => `- [${c.name}](${absoluteUrl(`/categories/${c.slug}`)}): ${c.description}`).join("\n")}

## Most active products

${items.map((p) => `- [${line(p.name)}](${absoluteUrl(`/products/${p.slug}`)}): ${line(p.tagline)}. ${priceLabel(p)}`).join("\n") || "None yet."}
`;
  return new Response(body, { headers: { ...API_HEADERS, "content-type": "text/plain; charset=utf-8" } });
}
