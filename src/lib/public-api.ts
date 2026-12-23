import type { PricingModel } from "@/generated/prisma/enums";
import { absoluteUrl, isDemo, site } from "./config";
import { averageRating, PRICING_LABELS } from "./format";
import type { ProductCardData, ProductDetail } from "./queries";
import { reviewCounts } from "./scoring";
import { videoEmbed } from "./video";

const when = (date: Date | null) => date?.toISOString() ?? null;
const round = (n: number, digits = 1) => Number(n.toFixed(digits));

/** The one shape used by the REST API, the MCP server and the JSON feed. */
export function publicProduct(p: ProductCardData | ProductDetail) {
  const rating = averageRating(p);
  return {
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    listing_url: absoluteUrl(`/products/${p.slug}`),
    website_url: p.url,
    categories: p.categories.map((c) => c.name),
    pricing_model: PRICING_LABELS[p.pricingModel],
    starting_price_usd: p.startingPriceCents === null ? null : p.startingPriceCents / 100,
    pricing_url: p.pricingUrl,
    status: p.discontinuedAt ? "discontinued" : p.siteStatus === "DOWN" ? "website_not_answering" : "active",
    platforms: p.platforms,
    use_cases: p.useCases,
    audiences: p.audiences,
    alternatives: p.alternatives,
    // An empty list means the maker hasn't answered, not that the answer is no.
    stated_by_maker: {
      integrations: p.integrations,
      data_stored_in: p.dataRegions,
      safeguards: p.safeguards,
      payment_methods: p.paymentMethods,
      billing_currencies: p.currencies,
      languages: p.languages,
      last_confirmed_at: p.detailsConfirmedAt.toISOString(),
    },
    checked_by_us: {
      website: { result: p.siteStatus.toLowerCase(), at: when(p.siteCheckedAt) },
      price_on_makers_site: { result: p.priceCheck?.toLowerCase() ?? "not_checked", at: when(p.priceCheckedAt) },
      listed_by_site_owner: { result: p.ownerProvenAt ? "proven" : "not_proven", at: when(p.ownerProvenAt) },
    },
    maker: { name: p.owner.name, profile_url: absoluteUrl(`/makers/${p.owner.handle}`) },
    launched_at: p.launchAt.toISOString(),
    upvotes: p.voteCount,
    visibility_score: round(p.visibilityScore),
    rating: rating === null ? null : { average: round(rating), count: p.reviewCount },
    verified_mrr:
      p.mrrCents && p.mrrCurrency && p.mrrVerifiedAt
        ? { amount: p.mrrCents / 100, currency: p.mrrCurrency.toUpperCase(), verified_at: p.mrrVerifiedAt.toISOString() }
        : null,
    ...(isDemo && { demo_data: true }),
  };
}

const APPLICATION_CATEGORY: Record<string, string> = {
  "developer-tools": "DeveloperApplication",
  design: "DesignApplication",
  finance: "FinanceApplication",
  education: "EducationalApplication",
};
const FREE: PricingModel[] = ["FREE", "FREEMIUM", "OPEN_SOURCE"];

export function productJsonLd(p: ProductDetail) {
  const rating = averageRating(p);
  const images = p.media.filter((m) => m.type === "IMAGE").map((m) => new URL(m.url, site.url).href);
  const video = p.media.find((m) => m.type === "VIDEO");
  const price = FREE.includes(p.pricingModel) ? 0 : p.startingPriceCents === null ? null : p.startingPriceCents / 100;
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": absoluteUrl(`/products/${p.slug}`),
    name: p.name,
    headline: p.tagline,
    description: p.description,
    url: p.url,
    mainEntityOfPage: absoluteUrl(`/products/${p.slug}`),
    applicationCategory: p.categories.map((c) => APPLICATION_CATEGORY[c.slug]).find(Boolean) ?? "BusinessApplication",
    applicationSubCategory: p.categories.map((c) => c.name),
    operatingSystem: p.platforms.join(", "),
    featureList: p.useCases,
    audience: p.audiences.map((audienceType) => ({ "@type": "Audience", audienceType })),
    datePublished: p.launchAt.toISOString(),
    dateModified: p.updatedAt.toISOString(),
    author: { "@type": "Person", name: p.owner.name ?? p.owner.handle, url: absoluteUrl(`/makers/${p.owner.handle}`) },
    ...(p.logoUrl && { image: new URL(p.logoUrl, site.url).href }),
    ...(images.length && { screenshot: images }),
    ...(video && { subjectOf: { "@type": "WebPage", url: videoEmbed(video.url) ?? video.url } }),
    ...(price !== null && { offers: { "@type": "Offer", price, priceCurrency: "USD" } }),
    ...(rating !== null && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: round(rating), ratingCount: p.reviewCount, bestRating: 5, worstRating: 1 },
      review: p.reviews.filter((r) => reviewCounts(r)).slice(0, 5).map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: r.user.name ?? r.user.handle },
        datePublished: r.createdAt.toISOString(),
        reviewBody: r.body,
        reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
      })),
    }),
  };
}

export const API_HEADERS = {
  "access-control-allow-origin": "*",
  "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
  ...(isDemo && { "x-robots-tag": "noindex" }),
};
