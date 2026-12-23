/** The questions buyers ask before anything else. Makers pick from fixed answers so listings can be compared. */

export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CNY", "INR", "CAD", "AUD", "CHF", "SGD", "BRL", "MXN"] as const;
export const PAYMENT_METHODS = ["Card", "PayPal", "Apple Pay or Google Pay", "Bank transfer", "Invoice", "Mobile wallet", "Crypto"] as const;
export const DATA_REGIONS = ["United States", "European Union", "United Kingdom", "Canada", "Brazil", "India", "Japan", "Singapore", "Australia", "Middle East and Africa", "Your own servers"] as const;
export const SAFEGUARDS = ["Data export", "Two-factor sign-in", "Single sign-on", "Audit log", "GDPR data agreement", "SOC 2 report", "ISO 27001"] as const;
export const LANGUAGES = ["English", "Spanish", "French", "German", "Portuguese", "Italian", "Chinese", "Japanese", "Korean", "Hindi", "Arabic", "Indonesian"] as const;

export type FactKey = "paymentMethods" | "currencies" | "dataRegions" | "safeguards" | "integrations" | "languages";

export const FACTS: { key: FactKey; label: string; options?: readonly string[] }[] = [
  { key: "integrations", label: "Works with" },
  { key: "dataRegions", label: "Stores data in", options: DATA_REGIONS },
  { key: "safeguards", label: "Safeguards", options: SAFEGUARDS },
  { key: "paymentMethods", label: "Pay by", options: PAYMENT_METHODS },
  { key: "currencies", label: "Bills in", options: CURRENCIES },
  { key: "languages", label: "Languages", options: LANGUAGES },
];

/** What a reader can report as wrong. */
export const CORRECTABLE = ["Price", "Description", "Platforms", ...FACTS.map((f) => f.label), "Something else"] as const;

/** After this long without a word from the maker, a listing's details are shown as possibly out of date. */
export const STALE_DAYS = 180;
export const isStale = (confirmedAt: Date, now = Date.now()) => now - confirmedAt.getTime() > STALE_DAYS * 86_400_000;
