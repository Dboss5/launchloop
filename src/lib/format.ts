import type { PricingModel, ReviewBasis } from "@/generated/prisma/enums";

export const PRICING_LABELS: Record<PricingModel, string> = {
  FREE: "Free",
  FREEMIUM: "Freemium",
  PAID: "One-time purchase",
  SUBSCRIPTION: "Subscription",
  OPEN_SOURCE: "Open source",
};

/** Self-reported, and shown that way. */
export const BASIS_LABELS: Record<ReviewBasis, string> = { PAID: "Paying customer", FREE_PLAN: "Uses it for free", TRIAL: "Tried it" };

export const PLATFORMS = ["Web", "macOS", "Windows", "Linux", "iOS", "Android", "Browser extension", "API", "CLI"] as const;

export function money(cents: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}

export function compact(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

export function timeAgo(date: Date, now = Date.now()) {
  const seconds = Math.max(0, (now - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const steps: [number, string][] = [[3600, "m"], [86_400, "h"], [604_800, "d"], [2_629_800, "w"], [31_557_600, "mo"]];
  const sizes = [60, 3600, 86_400, 604_800, 2_629_800];
  const index = steps.findIndex(([limit]) => seconds < limit);
  if (index === -1) return `${Math.floor(seconds / 31_557_600)}y ago`;
  return `${Math.floor(seconds / sizes[index])}${steps[index][1]} ago`;
}

export function averageRating(p: { ratingSum: number; reviewCount: number }) {
  return p.reviewCount ? p.ratingSum / p.reviewCount : null;
}

export function priceLabel(p: { pricingModel: PricingModel; startingPriceCents: number | null }) {
  const label = PRICING_LABELS[p.pricingModel];
  if (!p.startingPriceCents) return label;
  return `${label}, from ${money(p.startingPriceCents)}${p.pricingModel === "PAID" ? "" : "/mo"}`;
}
