type Price = {
  currency: string;
  unit_amount: number | null;
  unit_amount_decimal?: string | null;
  recurring: { interval: "day" | "week" | "month" | "year"; interval_count: number; usage_type?: string } | null;
};
export type StripeSubscription = {
  id: string;
  livemode: boolean;
  items: { data: { quantity?: number; price: Price }[] };
};

const PER_MONTH = { day: 365 / 12, week: 52 / 12, month: 1, year: 1 / 12 };

/** Monthly value of active subscriptions, before discounts. Reports the largest currency only. */
export function monthlyRevenue(subscriptions: StripeSubscription[]) {
  const totals = new Map<string, number>();
  for (const item of subscriptions.flatMap((s) => s.items.data)) {
    const { price } = item;
    if (!price.recurring || price.recurring.usage_type === "metered") continue;
    const amount = price.unit_amount ?? Number(price.unit_amount_decimal ?? 0);
    const monthly = (amount * (item.quantity ?? 1) * PER_MONTH[price.recurring.interval]) / price.recurring.interval_count;
    totals.set(price.currency, (totals.get(price.currency) ?? 0) + monthly);
  }
  const [top] = [...totals].sort((a, b) => b[1] - a[1]);
  return top ? { currency: top[0], cents: Math.round(top[1]) } : null;
}

export class MrrError extends Error {}

/** Reads active subscriptions with a restricted key. The key is used once and never stored or logged. */
export async function readStripeMrr(key: string) {
  if (!/^rk_live_[A-Za-z0-9]{10,}$/.test(key)) {
    throw new MrrError("Use a restricted live key. It starts with rk_live_.");
  }
  const subscriptions: StripeSubscription[] = [];
  let after = "";
  for (let page = 0; page < 50; page++) {
    const query = new URLSearchParams({ status: "active", limit: "100", ...(after && { starting_after: after }) });
    const res = await fetch(`https://api.stripe.com/v1/subscriptions?${query}`, {
      headers: { authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 401) throw new MrrError("Stripe didn't accept that key.");
    if (res.status === 403) throw new MrrError("That key needs read access to Subscriptions.");
    if (!res.ok) throw new MrrError("Stripe didn't answer. Try again in a minute.");
    const body = (await res.json()) as { data: StripeSubscription[]; has_more: boolean };
    subscriptions.push(...body.data);
    if (!body.has_more) {
      const result = monthlyRevenue(subscriptions);
      if (!result?.cents) throw new MrrError("That Stripe account has no active subscriptions.");
      return result;
    }
    after = body.data[body.data.length - 1].id;
  }
  throw new MrrError("That account has more than 5,000 subscriptions, which this check can't read yet.");
}
