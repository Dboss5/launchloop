import "server-only";
import type { Match, Need } from "./match";
import { publicProduct } from "./public-api";
import { findMatches, type ProductCardData } from "./queries";

/** Up to three products and the reason for each line, for the API and the MCP server. */
export async function matchReport(need: Need) {
  const { considered, matches, near } = await findMatches(need);
  const shape = (m: Match<ProductCardData>) => ({ product: publicProduct(m.product), requirements: m.reasons });
  return { considered, matches: matches.slice(0, 3).map(shape), near_misses: matches.length ? [] : near.slice(0, 3).map(shape) };
}
