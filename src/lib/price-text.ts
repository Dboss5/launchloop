import type { PriceCheck, PricingModel } from "@/generated/prisma/enums";

const AMOUNT = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?`;
const PRICE = new RegExp(String.raw`(?:US\$|\$|USD)\s?(${AMOUNT})(?![\d.,]*\d)|(?<![\d.,])(${AMOUNT})\s?(?:USD|dollars)\b`, "gi");
const FREE = /\b(?:free|no cost)\b/i;

/**
 * Looks for the stated price in the visible text of a pricing page. It only ever says what it
 * saw: a page that draws its prices with JavaScript is UNREADABLE, not wrong.
 */
export function findPrice(text: string, model: PricingModel, cents: number | null): PriceCheck | null {
  if (model === "OPEN_SOURCE" && !cents) return null;
  const seen = [...text.matchAll(PRICE)].map((m) => Math.round(Number((m[1] ?? m[2]).replaceAll(",", "")) * 100));
  if (!cents) return FREE.test(text) ? "FOUND" : seen.length ? "NOT_FOUND" : "UNREADABLE";
  if (seen.includes(cents)) return "FOUND";
  return seen.length ? "NOT_FOUND" : "UNREADABLE";
}
