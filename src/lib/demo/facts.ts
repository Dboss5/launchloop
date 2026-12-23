import type { Prisma } from "@/generated/prisma/client";

/** Buying facts, check results, price changes and reports for the fictional products. All invented. */

type Facts = Partial<Pick<Prisma.ProductUncheckedCreateInput, "integrations" | "paymentMethods" | "currencies" | "dataRegions" | "safeguards" | "languages">>;
type Demo = {
  facts?: Facts;
  price?: "FOUND" | "NOT_FOUND" | "UNREADABLE";
  proven?: boolean;
  /** Earlier prices in dollars, as [days ago it started, price]. */
  was?: [number, number][];
  reports?: { field: string; suggestion: string; status: "OPEN" | "ACCEPTED" | "DECLINED"; response?: string; daysAgo: number }[];
};

export const DEMO_FACTS: Record<string, Demo> = {
  snagfox: { price: "FOUND", proven: true, facts: { integrations: ["GitHub", "GitLab", "Slack"], paymentMethods: ["Card"], currencies: ["USD", "EUR"], dataRegions: ["United States", "European Union"], safeguards: ["Data export", "Two-factor sign-in", "Single sign-on"], languages: ["English"] } },
  cuebarn: { price: "FOUND", facts: { paymentMethods: ["Card", "PayPal"], currencies: ["USD"], dataRegions: ["United States"], languages: ["English", "German", "Spanish"] } },
  invoxel: { price: "FOUND", proven: true, facts: { integrations: ["Stripe", "Google Calendar", "Slack"], paymentMethods: ["Card", "PayPal", "Bank transfer"], currencies: ["USD", "EUR", "GBP"], dataRegions: ["European Union"], safeguards: ["Data export", "Two-factor sign-in", "GDPR data agreement"], languages: ["English", "French", "German"] } },
  fernloop: { price: "UNREADABLE", facts: { integrations: ["Google Calendar", "GitHub"], languages: ["English"] } },
  patchwren: { proven: true, facts: { integrations: ["GitHub", "GitLab"], dataRegions: ["Your own servers"], safeguards: ["Data export"], languages: ["English"] } },
  mailorchard: { price: "NOT_FOUND", facts: { integrations: ["Segment"], paymentMethods: ["Card"], currencies: ["USD"], dataRegions: ["United States"] }, reports: [{ field: "Price", suggestion: "The pricing page now starts at $45 a month, not $39.", status: "OPEN", daysAgo: 0.2 }] },
  gridhollow: { price: "FOUND", facts: { integrations: ["Google Sheets", "Excel"], paymentMethods: ["Card"], currencies: ["USD", "EUR"], dataRegions: ["European Union"], safeguards: ["Data export"] } },
  standupple: { price: "FOUND", proven: true, facts: { integrations: ["Slack", "Microsoft Teams"], paymentMethods: ["Card", "Apple Pay or Google Pay"], currencies: ["USD"], dataRegions: ["United States"], safeguards: ["Two-factor sign-in", "Data export"], languages: ["English", "Portuguese", "Japanese"] } },
  tracewick: {
    price: "FOUND", proven: true, was: [[18, 59]],
    facts: { integrations: ["OpenTelemetry", "Slack", "PagerDuty"], paymentMethods: ["Card", "Invoice"], currencies: ["USD", "EUR", "GBP"], dataRegions: ["United States", "European Union", "Singapore"], safeguards: ["Data export", "Two-factor sign-in", "Single sign-on", "Audit log", "GDPR data agreement", "SOC 2 report"], languages: ["English"] },
    reports: [
      { field: "Platforms", suggestion: "There's a command line tool now too.", status: "DECLINED", response: "It's a private beta. We'll list it when anyone can install it.", daysAgo: 4 },
      { field: "Price", suggestion: "The entry plan dropped to $49 last week.", status: "ACCEPTED", response: "Right, thank you. Updated.", daysAgo: 6 },
    ],
  },
  pollenbase: { price: "FOUND", facts: { integrations: ["Intercom", "Zendesk", "Slack"], paymentMethods: ["Card", "Invoice"], currencies: ["USD"], dataRegions: ["United States"], safeguards: ["Two-factor sign-in", "GDPR data agreement"] } },
  quillfern: { price: "UNREADABLE", facts: { integrations: ["Figma", "GitHub"], paymentMethods: ["Card"], currencies: ["USD"], languages: ["English", "Japanese", "French"] } },
  briskmoor: { price: "FOUND", facts: { integrations: ["PostgreSQL", "MySQL"], paymentMethods: ["Card"], currencies: ["USD"], dataRegions: ["Your own servers", "United States"], safeguards: ["Audit log", "Data export"] } },
};
