import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/config";

export const metadata: Metadata = {
  title: "API and MCP",
  description: "Read every listing through a public JSON API, an MCP server, a JSON feed or llms.txt.",
  alternates: { canonical: "/developers" },
};

const ENDPOINTS = [
  ["GET /api/v1/products", "Search and filter. Takes q, category, pricing, platform, sort, limit (up to 100) and offset."],
  ["GET /api/v1/products/{slug}", "One listing, with check results and dates, price history, corrections, reviews and comparable products."],
  ["GET /api/v1/match", "Up to three products for a set of needs, with reasons. Takes need, budget, platform, works_with, region, pay, currency and safeguards (repeatable)."],
  ["GET /feed.json", "The 50 newest launches as a JSON Feed."],
  ["GET /llms.txt", "A plain-text guide to the directory for language models."],
] as const;

const TOOLS = [
  ["search_products", "Find products by need, category, price or platform."],
  ["match_products", "Get up to three products that meet a buyer's requirements, with reasons."],
  ["get_product", "Read one listing in full."],
  ["get_leaderboard", "See top launches for a day, week or month."],
  ["find_alternatives", "Compare a product with similar ones."],
] as const;

export default function Developers() {
  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header>
        <h1 className="text-3xl font-bold">API and MCP</h1>
        <p className="mt-2 text-muted-foreground">Every listing is open to AI assistants and scripts. No key needed, read only.</p>
      </header>
      <section aria-labelledby="mcp">
        <h2 id="mcp" className="text-xl font-bold">MCP server</h2>
        <p className="mt-2">Add this address to any assistant that supports remote MCP servers over Streamable HTTP.</p>
        <Code>{absoluteUrl("/api/mcp")}</Code>
        <Rows rows={TOOLS} />
      </section>
      <section aria-labelledby="rest">
        <h2 id="rest" className="text-xl font-bold">JSON endpoints</h2>
        <Rows rows={ENDPOINTS} />
        <Code>{`curl "${absoluteUrl("/api/v1/products?category=ai&sort=rating&limit=5")}"`}</Code>
        <p className="mt-3 text-sm text-muted-foreground">Responses are cached for a minute. Product pages also carry schema.org SoftwareApplication data.</p>
      </section>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return <pre className="mt-3 overflow-x-auto rounded-xl border bg-card p-4 text-sm"><code>{children}</code></pre>;
}

function Rows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className="mt-4 divide-y rounded-xl border bg-card">
      {rows.map(([name, text]) => (
        <div key={name} className="p-4">
          <dt className="font-mono text-sm font-semibold break-words text-tech-ink">{name}</dt>
          <dd className="mt-1 text-sm text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
