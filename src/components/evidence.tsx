import Link from "next/link";
import { CircleAlert, CircleCheck, CircleDashed } from "lucide-react";
import { FACTS, isStale } from "@/lib/buying-facts";
import { priceLabel, timeAgo } from "@/lib/format";
import type { ProductCardData, ProductDetail } from "@/lib/queries";
import { ProductLogo } from "./product-logo";

type Tone = "good" | "warn" | "none";
const ICON = { good: CircleCheck, warn: CircleAlert, none: CircleDashed };
const COLOR = { good: "text-verified-ink", warn: "text-amber-600 dark:text-amber-400", none: "text-muted-foreground" };

type Check = { tone: Tone; claim: string; how: string; at?: Date | null };

export function checksFor(p: ProductCardData): Check[] {
  const site: Check =
    p.siteStatus === "DOWN" ? { tone: "warn", claim: "The website isn't answering", how: "Several daily visits in a row failed", at: p.siteDownSince }
    : p.siteFailures > 0 ? { tone: "warn", claim: "The website didn't answer last time", how: "We'll keep trying every day", at: p.siteCheckedAt }
    : p.siteStatus === "UP" ? { tone: "good", claim: "The website works", how: "Visited by LaunchLoop", at: p.siteCheckedAt }
    : { tone: "none", claim: "Website not visited yet", how: "Every listed site gets a daily visit" };
  const price: Check =
    p.priceCheck === "FOUND" ? { tone: "good", claim: "The price matches", how: "Found on the maker's pricing page", at: p.priceCheckedAt }
    : p.priceCheck === "NOT_FOUND" ? { tone: "warn", claim: "The price may have changed", how: "The maker's page shows other prices", at: p.priceCheckedAt }
    : p.priceCheck === "UNREADABLE" ? { tone: "none", claim: "Price not confirmed", how: "The maker's page shows no price we can read", at: p.priceCheckedAt }
    : { tone: "none", claim: "Price not checked", how: "This is what the maker told us" };
  return [
    site,
    price,
    p.ownerProvenAt
      ? { tone: "good", claim: "Listed by the site's owner", how: "The site carries this listing's code", at: p.ownerProvenAt }
      : { tone: "none", claim: "Owner not proven", how: "The maker hasn't linked the site to this listing" },
    isStale(p.detailsConfirmedAt)
      ? { tone: "warn", claim: "Details may be out of date", how: "Last confirmed by the maker", at: p.detailsConfirmedAt }
      : { tone: "good", claim: "Details are current", how: "Confirmed by the maker", at: p.detailsConfirmedAt },
    ...(p.mrrVerifiedAt ? [{ tone: "good" as const, claim: "Revenue is confirmed", how: "Read from the maker's Stripe account", at: p.mrrVerifiedAt }] : []),
  ];
}

export function Evidence({ product }: { product: ProductCardData }) {
  return (
    <section aria-label="What we checked" className="rounded-xl border bg-card p-5">
      <h2 className="font-semibold">What we checked</h2>
      <ul className="mt-3 space-y-3 text-sm">
        {checksFor(product).map(({ tone, claim, how, at }) => {
          const Icon = ICON[tone];
          return (
            <li key={claim} className="flex gap-2.5">
              <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${COLOR[tone]}`} />
              <span>
                <span className="block font-medium">{claim}</span>
                <span className="block text-muted-foreground">{how}{at && <>, <time dateTime={at.toISOString()}>{timeAgo(at)}</time></>}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Link href="/how-it-works#checks" className="mt-4 inline-block text-sm font-medium text-tech-ink hover:underline">How we check</Link>
    </section>
  );
}

export function StatusNotice({ product: p, peers }: { product: ProductCardData; peers: ProductCardData[] }) {
  if (!p.discontinuedAt && p.siteStatus !== "DOWN") return null;
  const since = p.discontinuedAt ?? p.siteDownSince;
  const date = since?.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
  return (
    <section aria-labelledby="closed" className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-5">
      <h2 id="closed" className="font-semibold">{p.discontinuedAt ? `${p.name} was discontinued` : `The website for ${p.name} isn't answering`}</h2>
      <p className="mt-1 text-sm">
        {p.discontinuedAt ? `The maker closed it on ${date}.` : `It stopped answering on ${date}. We visit every day, and this notice goes away when it's back.`}{" "}
        The page stays up so you can still find out what happened, but it&apos;s out of the rankings.
      </p>
      {peers.length > 0 && (
        <>
          <p className="mt-4 text-sm font-semibold">Similar products that work today</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {peers.map((peer) => (
              <li key={peer.id}>
                <Link href={`/products/${peer.slug}`} className="flex items-center gap-2 rounded-lg border bg-card py-1.5 pr-3 pl-1.5 text-sm font-medium hover:border-foreground">
                  <ProductLogo name={peer.name} src={peer.logoUrl} className="size-7 rounded-md text-sm" />{peer.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function BuyingFacts({ product }: { product: ProductCardData }) {
  return (
    <section aria-labelledby="before">
      <h2 id="before" className="text-xl font-bold">Before you buy</h2>
      <p className="mt-1 text-sm text-muted-foreground">Answers from the maker. A gap means they haven&apos;t told us.</p>
      <dl className="mt-4 grid gap-x-6 rounded-xl border bg-card px-5 text-sm sm:grid-cols-2">
        {FACTS.map(({ key, label }) => (
          <div key={key} className="border-b py-3 last:border-0 sm:nth-last-2:border-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={product[key].length ? "mt-0.5 font-medium" : "mt-0.5 text-muted-foreground italic"}>{product[key].join(", ") || "Not answered"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function PriceHistory({ prices }: { prices: ProductDetail["prices"] }) {
  if (prices.length < 2) return null;
  return (
    <section aria-labelledby="prices">
      <h2 id="prices" className="text-xl font-bold">Price history</h2>
      <ol className="mt-4 space-y-2 border-l-2 pl-4 text-sm">
        {prices.map((change, i) => (
          <li key={change.id} className="flex flex-wrap gap-x-3">
            <time dateTime={change.createdAt.toISOString()} className="w-28 text-muted-foreground tabular-nums">{change.createdAt.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })}</time>
            <span className={i ? "text-muted-foreground" : "font-semibold"}>{priceLabel(change)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
