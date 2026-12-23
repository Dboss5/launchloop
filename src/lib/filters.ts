import { PricingModel } from "@/generated/prisma/enums";
import { PLATFORMS } from "./format";
import type { Filters, Sort } from "./queries";

export const SORT_LABELS: Record<Sort, string> = {
  visibility: "Most active",
  newest: "Newest",
  upvotes: "Most upvoted",
  rating: "Best rated",
};

export type RawQuery = Record<string, string | string[] | undefined>;

/** Reads filters from a query string. Unknown values are dropped rather than rejected. */
export function parseFilters(query: RawQuery): Filters & { sort: Sort } {
  const one = (key: string) => {
    const value = query[key];
    return typeof value === "string" && value.trim() ? value.trim().slice(0, 100) : undefined;
  };
  const pricing = one("pricing")?.toUpperCase();
  const platform = one("platform")?.toLowerCase();
  const sort = one("sort") as Sort | undefined;
  return {
    q: one("q"),
    category: one("category"),
    pricing: pricing && pricing in PricingModel ? (pricing as PricingModel) : undefined,
    platform: PLATFORMS.find((p) => p.toLowerCase() === platform),
    sort: sort && sort in SORT_LABELS ? sort : "visibility",
  };
}
