import { describe, expect, it } from "vitest";
import { databaseUrls, forNodePostgres } from "@/lib/database-url";
import { hasNeed, matchProducts, type Matchable } from "@/lib/match";
import { parseNeed } from "@/lib/need";
import { findPrice } from "@/lib/price-text";
import { monthlyRevenue, type StripeSubscription } from "@/lib/mrr";
import { readMetadata } from "@/lib/page-metadata";
import { parseDay, periodRange } from "@/lib/periods";
import { assertFetchable, fetchPage, isPublicAddress } from "@/lib/safe-fetch";
import { launchScore, visibilityScore } from "@/lib/scoring";
import { slugify, uniqueSlug } from "@/lib/slug";
import { productInput } from "@/lib/validation";
import { videoEmbed } from "@/lib/video";

describe("scoring", () => {
  it("lets recent momentum beat a slightly higher total", () => {
    expect(launchScore(50, 20)).toBeGreaterThan(launchScore(55, 0));
  });
  it("halves activity after 30 days and never passes 100", () => {
    const fresh = visibilityScore([{ kind: "vote", ageDays: 0 }]);
    const old = visibilityScore([{ kind: "vote", ageDays: 30 }]);
    expect(old / fresh).toBeCloseTo(0.5, 2);
    expect(visibilityScore(Array(5000).fill({ kind: "update", ageDays: 0 }))).toBeLessThanOrEqual(100);
  });
});

describe("periods", () => {
  it("starts weeks on Monday in UTC", () => {
    const sunday = new Date("2026-12-27T23:59:00Z");
    expect(periodRange("weekly", sunday).start.toISOString()).toBe("2026-12-21T00:00:00.000Z");
  });
  it("rolls months over the year end", () => {
    expect(periodRange("monthly", new Date("2026-12-31T12:00:00Z")).end.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
  it("treats bad and future days as today", () => {
    const now = new Date("2026-12-23T10:00:00Z");
    expect(parseDay("nonsense", now)).toBe(now);
    expect(parseDay("2030-01-01", now)).toBe(now);
  });
});

describe("safe fetch", () => {
  it.each(["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "100.64.0.1", "0.0.0.0", "::1", "::ffff:127.0.0.1", "fd00::1", "fe80::1"])(
    "rejects %s", (ip) => expect(isPublicAddress(ip)).toBe(false),
  );
  it("accepts public addresses", () => expect(isPublicAddress("93.184.216.34")).toBe(true));
  it.each(["file:///etc/passwd", "http://127.0.0.1/", "http://2130706433/", "http://[::1]/", "http://user:pw@example.com/", "http://example.com:8080/"])(
    "refuses %s", (url) => expect(() => assertFetchable(new URL(url))).toThrow(),
  );
  it("refuses a hostname that resolves to a private address", async () => {
    await expect(fetchPage("http://localhost/")).rejects.toThrow(/public internet/);
  });
});

describe("page metadata", () => {
  it("prefers Open Graph, resolves links and ignores scripts", () => {
    const m = readMetadata(
      `<html><head><title>Plain</title><META content="Acme &amp; Co" property="og:title"><meta name=description content='Does things'>
       <link rel="icon" href="/i.png"><meta property="og:image" content="http://insecure.example/x.png">
       <script>var x = "<meta property='og:title' content='no'>"</script></head><body><p>Hello <b>there</b></p></body></html>`,
      "https://acme.example/page",
    );
    expect(m).toMatchObject({ title: "Acme & Co", description: "Does things", icon: "https://acme.example/i.png", image: null });
    expect(m.text).toBe("Plain Hello there".replace("Plain ", ""));
  });
  it.each([["unclosed tags", "<meta ".repeat(170_000)], ["long names", `<meta ${"a".repeat(3900)}>`.repeat(250)], ["open comments", "<!--".repeat(250_000)], ["deep nesting", "<div>".repeat(200_000)]])(
    "stays fast on %s", (_, html) => {
      const start = performance.now();
      readMetadata(html, "https://x.example/");
      expect(performance.now() - start).toBeLessThan(1500);
    },
  );
});

describe("Stripe MRR", () => {
  const sub = (currency: string, unit_amount: number, interval: "month" | "year", quantity = 1): StripeSubscription => ({
    id: "s", livemode: true, items: { data: [{ quantity, price: { currency, unit_amount, recurring: { interval, interval_count: 1 } } }] },
  });
  it("normalises yearly plans and quantities", () => {
    expect(monthlyRevenue([sub("usd", 12_000, "year"), sub("usd", 500, "month", 3)])).toEqual({ currency: "usd", cents: 2500 });
  });
  it("never adds currencies together", () => {
    expect(monthlyRevenue([sub("usd", 1000, "month"), sub("eur", 9000, "month")])).toEqual({ currency: "eur", cents: 9000 });
  });
});

describe("input", () => {
  const valid = {
    url: "https://acme.example", name: "Acme", tagline: "Does a useful thing", description: "A sentence that is long enough to pass the check.",
    logoUrl: "", pricingModel: "FREE" as const, startingPrice: null, platforms: ["Web" as const], categories: ["ai"], useCases: [], audiences: [], alternatives: [], media: [], launchAt: null, pricingUrl: "", integrations: [], paymentMethods: [], currencies: [], dataRegions: [], safeguards: [], languages: [], teaser: true,
  };
  it("accepts a normal listing", () => expect(productInput.safeParse(valid).success).toBe(true));
  it.each(["javascript:alert(1)", "data:text/html,x", "ftp://a.example"])("rejects %s links", (url) => {
    expect(productInput.safeParse({ ...valid, url }).success).toBe(false);
    expect(productInput.safeParse({ ...valid, media: [url] }).success).toBe(false);
  });
  it("only embeds known video hosts", () => {
    expect(videoEmbed("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbed("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
  });
  it("makes free slugs", async () => {
    expect(slugify("Café: Déjà Vu!")).toBe("cafe-deja-vu");
    expect(await uniqueSlug("A", async (s) => s === "a")).toBe("a-2");
  });
});

describe("database connection", () => {
  const pooled = "postgres://u:p%40ss@aws-0-eu.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true";
  const direct = "postgres://u:p%40ss@aws-0-eu.pooler.supabase.com:5432/postgres?sslmode=require";
  const integration = { POSTGRES_PRISMA_URL: pooled, POSTGRES_URL_NON_POOLING: direct };

  it("uses the names from Vercel's Supabase integration, but never in previews", () => {
    expect(databaseUrls({ ...integration, VERCEL_ENV: "production" })).toEqual({ pooled, direct });
    expect(databaseUrls({ ...integration, VERCEL_ENV: "preview" })).toEqual({});
    expect(databaseUrls({})).toEqual({});
  });
  it("keeps a hand-set database apart from the integration's", () => {
    const own = "postgresql://a:b@localhost:5432/app";
    expect(databaseUrls({ ...integration, DATABASE_URL: own })).toEqual({ pooled: own, direct: own });
  });
  it("encrypts Supabase connections and leaves the password intact", () => {
    const url = databaseUrls({ DATABASE_URL: "postgresql://u:p%40ss@db.abc.supabase.co:5432/postgres" }).pooled!;
    expect(url).toContain("sslmode=require");
    expect(forNodePostgres(url)).toContain("uselibpqcompat=true");
    expect(decodeURIComponent(new URL(url).password)).toBe("p@ss");
  });
});

describe("price check", () => {
  const seen = (text: string, dollars: number | null, model: "SUBSCRIPTION" | "FREE" | "OPEN_SOURCE" = "SUBSCRIPTION") => findPrice(text, model, dollars && dollars * 100);
  it("finds the stated price in common formats", () => {
    for (const text of ["Pro $19/mo", "US$ 19.00 per user", "USD 19", "19 USD monthly", "From $9, $19 and $99"]) expect(seen(text, 19), text).toBe("FOUND");
    expect(seen("Enterprise $1,200 a year", 1200)).toBe("FOUND");
  });
  it("doesn't confuse a longer number with the price", () => {
    for (const text of ["$190", "$19.50", "$1,900", "$119"]) expect(seen(text, 19), text).toBe("NOT_FOUND");
  });
  it("says so when a page has no readable price", () => {
    expect(seen("Loading plans", 19)).toBe("UNREADABLE");
    expect(seen("Free forever", null, "FREE")).toBe("FOUND");
    expect(seen("", null, "OPEN_SOURCE")).toBeNull();
  });
});

describe("matching", () => {
  const base: Matchable = {
    id: "a", name: "Invoxel", tagline: "Invoices that chase themselves", description: "Sends invoices", url: "https://example.com", pricingModel: "SUBSCRIPTION", startingPriceCents: 1500,
    platforms: ["Web"], useCases: ["Late payment reminders"], audiences: ["Freelancers"], alternatives: [], paymentMethods: [], currencies: ["EUR"], dataRegions: ["European Union"], safeguards: ["Data export"], integrations: ["Slack"], categories: [{ name: "Finance" }], visibilityScore: 10,
  };
  const loud = { ...base, id: "b", startingPriceCents: 9900, visibilityScore: 99 };
  it("drops products that miss a requirement, however popular", () => {
    const { matches, near } = matchProducts([loud, base], { text: "chase late invoices", budget: 20 });
    expect(matches.map((m) => m.product.id)).toEqual(["a"]);
    expect(near.map((m) => m.product.id)).toEqual(["b"]);
  });
  it("never presents silence as a yes", () => {
    const [m] = matchProducts([base], { pay: "PayPal" }).matches;
    expect(m.reasons[0].verdict).toBe("unknown");
    const known = { ...base, id: "c", paymentMethods: ["PayPal"], visibilityScore: 0 };
    expect(matchProducts([base, known], { pay: "PayPal" }).matches[0].product.id).toBe("c");
  });
  it("needs more than one shared word", () => {
    expect(matchProducts([base], { text: "edit wedding videos invoices" }).matches).toEqual([]);
  });
  it("reads needs from an address and ignores nonsense", () => {
    expect(parseNeed({ budget: "-4", region: "european union", safeguards: ["data export", "magic"], pay: "gold" })).toMatchObject({ budget: undefined, region: "European Union", safeguards: ["Data export"], pay: undefined });
    expect(hasNeed(parseNeed({ need: "the best software for me" }))).toBe(false);
  });
});
