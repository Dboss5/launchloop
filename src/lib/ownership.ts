import "server-only";
import { createHmac } from "node:crypto";
import { fetchPage } from "./safe-fetch";

/** A code only this listing's maker is shown. Worthless anywhere but on their own site. */
export function ownerCode(productId: string) {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "local").update(`owner:${productId}`).digest("hex").slice(0, 24);
}

export const ownerTag = (productId: string) => `<meta name="launchloop-owner" content="${ownerCode(productId)}">`;

/** True when the listed site itself carries the code. The final address must still be on the listed domain. */
export async function siteProvesOwner(p: { id: string; url: string }, get: typeof fetchPage = fetchPage) {
  try {
    const page = await get(p.url);
    const bare = (url: string) => new URL(url).hostname.replace(/^www\./, "");
    return bare(page.url) === bare(p.url) && page.html.includes(ownerCode(p.id));
  } catch {
    return false;
  }
}

