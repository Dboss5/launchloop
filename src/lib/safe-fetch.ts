import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import type { LookupFunction } from "node:net";
import ipaddr from "ipaddr.js";

/**
 * Fetches a page someone else chose. The address is checked inside the socket's own DNS
 * lookup, so a hostname can't pass a check and then resolve somewhere private.
 */

const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 4;

export class FetchError extends Error {
  /** `answered` is set when a server replied, even if the reply was no use to us. */
  constructor(message: string, readonly answered?: { status: number }) {
    super(message);
  }
}

export function isPublicAddress(address: string) {
  try {
    // process() unwraps IPv4-mapped IPv6 addresses such as ::ffff:127.0.0.1.
    return ipaddr.process(address).range() === "unicast";
  } catch {
    return false;
  }
}

const publicLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new FetchError("That address isn't on the public internet."), "", 0);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

export function assertFetchable(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new FetchError("Use an http or https address.");
  if (url.username || url.password) throw new FetchError("Remove the username and password from the address.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new FetchError("Use a standard web port.");
  // Literal IPs never reach the DNS lookup, so check them here.
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (ipaddr.isValid(host) && !isPublicAddress(host)) throw new FetchError("That address isn't on the public internet.");
}

type Page = { url: string; html: string };

function request(url: URL, signal: AbortSignal): Promise<Page | { redirect: string }> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.get(
      url,
      {
        lookup: publicLookup,
        signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; ListingBot/1.0)",
          accept: "text/html,application/xhtml+xml",
          "accept-encoding": "identity",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.destroy();
          return resolve({ redirect: res.headers.location });
        }
        if (status !== 200) {
          res.destroy();
          return reject(new FetchError(`The site answered with status ${status}.`, { status }));
        }
        if (!/html/i.test(res.headers["content-type"] ?? "")) {
          res.destroy();
          return reject(new FetchError("That address isn't a web page.", { status }));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        const done = () => resolve({ url: url.href, html: Buffer.concat(chunks).toString("utf8") });
        res.on("data", (chunk: Buffer) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size > MAX_BYTES) {
            done();
            res.destroy();
          }
        });
        res.on("end", done);
        res.on("error", reject);
      },
    );
    req.on("error", reject);
  });
}

export async function fetchPage(input: string): Promise<Page> {
  let url = new URL(input);
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      assertFetchable(url);
      const result = await request(url, signal);
      if ("html" in result) return result;
      url = new URL(result.redirect, url);
    }
  } catch (error) {
    if (error instanceof FetchError) throw error;
    throw new FetchError(signal.aborted ? "The site took too long to answer." : "We couldn't reach that site.");
  }
  throw new FetchError("The site redirected too many times.");
}
