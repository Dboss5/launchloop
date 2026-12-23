import type { PricingModel } from "@/generated/prisma/enums";
import { money } from "./format";

/** Turns "what I need" into a short list with a reason for every line. No popularity until the very end. */

export type Need = {
  text?: string;
  /** Most the buyer will pay per month, in dollars. */
  budget?: number;
  platform?: string;
  pay?: string;
  currency?: string;
  region?: string;
  safeguards?: string[];
  worksWith?: string;
};

export type Verdict = "yes" | "no" | "unknown";
export type Reason = { need: string; verdict: Verdict; detail: string };

export type Matchable = {
  id: string; name: string; tagline: string; description: string; url: string;
  pricingModel: PricingModel; startingPriceCents: number | null;
  platforms: string[]; useCases: string[]; audiences: string[]; alternatives: string[];
  paymentMethods: string[]; currencies: string[]; dataRegions: string[]; safeguards: string[]; integrations: string[];
  categories: { name: string }[]; visibilityScore: number;
};

const FILLER = new Set("a an and any app apps are as at be best by can do for from get good have help helps i in into is it like me my need needs of on or our please service software some that the their them things to tool tools track us use want we when which will with without would you your".split(" "));

const stem = (word: string) => (word.length > 4 ? word.replace(/(ings?|ers?|ed|es|s)$/, "") : word);

export function needWords(text = "") {
  const words = text.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}+#.]+/gu) ?? [];
  return [...new Set(words.filter((w) => w.length > 1 && !FILLER.has(w)).map(stem))].slice(0, 12);
}

/** Words found, weighted by where: a use case says more than a passing mention in the description. */
export function relevance(p: Matchable, words: string[]) {
  const places: [string, number][] = [
    [[...p.useCases, p.name].join(" "), 4],
    [[p.tagline, ...p.audiences, ...p.categories.map((c) => c.name)].join(" "), 3],
    [p.alternatives.join(" "), 2],
    [p.description, 1],
  ];
  const tokens = places.map(([text, weight]) => [(text.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}+#.]+/gu) ?? []).map(stem), weight] as const);
  const hits = words.map((word) => Math.max(0, ...tokens.map(([list, weight]) => (list.some((t) => t === word || (word.length > 3 && t.startsWith(word))) ? weight : 0))));
  return { score: hits.reduce((a, b) => a + b, 0), matched: hits.filter(Boolean).length };
}

function fromList(need: string, wanted: string, list: string[], unsaid: string): Reason {
  if (!list.length) return { need, verdict: "unknown", detail: unsaid };
  const found = list.some((item) => item.toLowerCase() === wanted.toLowerCase());
  return { need, verdict: found ? "yes" : "no", detail: found ? "Listed by the maker" : `Maker lists ${list.join(", ")}` };
}

function price(p: Matchable, budget: number): Reason {
  const need = budget ? `Up to ${money(budget * 100)} a month` : "Free to use";
  const from = p.startingPriceCents;
  if (p.pricingModel === "FREE" || p.pricingModel === "OPEN_SOURCE") return { need, verdict: "yes", detail: p.pricingModel === "FREE" ? "Free" : "Open source" };
  if (p.pricingModel === "FREEMIUM") return { need, verdict: "yes", detail: from ? `Free plan, paid from ${money(from)}` : "Has a free plan" };
  if (from === null) return { need, verdict: "unknown", detail: "The maker hasn't given a price" };
  const label = `${money(from)}${p.pricingModel === "PAID" ? " once" : " a month"}`;
  if (p.pricingModel === "PAID" && budget) return { need, verdict: from <= budget * 100 ? "yes" : "unknown", detail: `${label}, no subscription` };
  return { need, verdict: from <= budget * 100 ? "yes" : "no", detail: `From ${label}` };
}

export function reasonsFor(p: Matchable, need: Need): Reason[] {
  const out: Reason[] = [];
  if (need.budget !== undefined) out.push(price(p, need.budget));
  if (need.platform) out.push(fromList(`Runs on ${need.platform}`, need.platform, p.platforms, "Platforms not given"));
  if (need.worksWith) out.push(fromList(`Works with ${need.worksWith}`, need.worksWith, p.integrations, "The maker hasn't listed integrations"));
  if (need.region) out.push(fromList(need.region === "Your own servers" ? "Runs on your own servers" : `Stores data in ${need.region}`, need.region, p.dataRegions, "The maker hasn't said where data is stored"));
  if (need.pay) out.push(fromList(`Pay by ${need.pay}`, need.pay, p.pricingModel === "FREE" ? [] : p.paymentMethods, p.pricingModel === "FREE" ? "Nothing to pay" : "The maker hasn't said how you can pay"));
  if (need.currency) out.push(fromList(`Bills in ${need.currency}`, need.currency, p.pricingModel === "FREE" ? [] : p.currencies, p.pricingModel === "FREE" ? "Nothing to pay" : "The maker hasn't said which currencies"));
  for (const s of need.safeguards ?? []) out.push(fromList(s, s, p.safeguards, "The maker hasn't answered"));
  return out.map((r) => (r.detail === "Nothing to pay" ? { ...r, verdict: "yes" } : r));
}

export type Match<T> = { product: T; reasons: Reason[]; misses: number; unknowns: number };

export function matchProducts<T extends Matchable>(products: T[], need: Need): { matches: Match<T>[]; near: Match<T>[] } {
  const words = needWords(need.text);
  const scored = products.flatMap((product) => {
    const { score, matched } = relevance(product, words);
    // At least half of what they typed has to be there, so one shared word doesn't make a match.
    if (words.length && matched < Math.ceil(words.length / 2)) return [];
    const reasons = reasonsFor(product, need);
    const count = (v: Verdict) => reasons.filter((r) => r.verdict === v).length;
    return [{ product, reasons, score, misses: count("no"), unknowns: count("unknown") }];
  });
  scored.sort((a, b) => a.misses - b.misses || a.unknowns - b.unknowns || b.score - a.score || b.product.visibilityScore - a.product.visibilityScore || a.product.id.localeCompare(b.product.id));
  const strip = ({ product, reasons, misses, unknowns }: (typeof scored)[number]) => ({ product, reasons, misses, unknowns });
  return {
    matches: scored.filter((m) => !m.misses).map(strip),
    near: scored.filter((m) => m.misses === 1).map(strip),
  };
}

export const hasNeed = (n: Need) => Boolean(needWords(n.text).length || n.budget !== undefined || n.platform || n.pay || n.currency || n.region || n.safeguards?.length || n.worksWith);
