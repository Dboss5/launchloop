import { CURRENCIES, DATA_REGIONS, PAYMENT_METHODS, SAFEGUARDS } from "./buying-facts";
import { PLATFORMS } from "./format";
import type { RawQuery } from "./filters";
import type { Need } from "./match";

/** Reads a buyer's needs from a query string. Unknown values are dropped rather than rejected. */
export function parseNeed(query: RawQuery): Need {
  const one = (key: string) => {
    const value = Array.isArray(query[key]) ? query[key][0] : query[key];
    return typeof value === "string" && value.trim() ? value.trim().slice(0, 200) : undefined;
  };
  const pick = (options: readonly string[], value?: string) => options.find((o) => o.toLowerCase() === value?.toLowerCase());
  const budget = one("budget");
  const amount = budget === undefined ? NaN : Number(budget);
  const wanted = query.safeguards === undefined ? [] : [query.safeguards].flat();
  return {
    text: one("need"),
    budget: Number.isFinite(amount) && amount >= 0 ? Math.min(amount, 1_000_000) : undefined,
    platform: pick(PLATFORMS, one("platform")),
    worksWith: one("works_with")?.slice(0, 60),
    region: pick(DATA_REGIONS, one("region")),
    pay: pick(PAYMENT_METHODS, one("pay")),
    currency: pick(CURRENCIES, one("currency")),
    safeguards: SAFEGUARDS.filter((s) => wanted.some((w) => w.toLowerCase() === s.toLowerCase())),
  };
}
