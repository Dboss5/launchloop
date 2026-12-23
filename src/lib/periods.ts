export const PERIODS = ["daily", "weekly", "monthly"] as const;
export type Period = (typeof PERIODS)[number];

const DAY = 86_400_000;

/** All boards run on UTC. Weeks start on Monday. */
export function periodRange(period: Period, at: Date) {
  const y = at.getUTCFullYear();
  const m = at.getUTCMonth();
  const d = at.getUTCDate();
  if (period === "monthly") return { start: new Date(Date.UTC(y, m, 1)), end: new Date(Date.UTC(y, m + 1, 1)) };
  const day = Date.UTC(y, m, d);
  if (period === "daily") return { start: new Date(day), end: new Date(day + DAY) };
  const monday = day - ((at.getUTCDay() + 6) % 7) * DAY;
  return { start: new Date(monday), end: new Date(monday + 7 * DAY) };
}

export function parsePeriod(value: unknown): Period {
  return PERIODS.includes(value as Period) ? (value as Period) : "daily";
}

/** Accepts YYYY-MM-DD. Anything else, or a future date, means today. */
export function parseDay(value: unknown, now = new Date()): Date {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return now;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date > now ? now : date;
}

export function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function periodLabel(period: Period, start: Date) {
  const f = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", { timeZone: "UTC", ...o });
  if (period === "monthly") return f(start, { month: "long", year: "numeric" });
  if (period === "daily") return f(start, { weekday: "long", month: "long", day: "numeric" });
  const end = new Date(start.getTime() + 6 * DAY);
  return `${f(start, { month: "short", day: "numeric" })} – ${f(end, { month: "short", day: "numeric" })}`;
}
