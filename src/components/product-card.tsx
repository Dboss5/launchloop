import Link from "next/link";
import { MessageCircle, TrendingUp } from "lucide-react";
import { site } from "@/lib/config";
import { priceLabel } from "@/lib/format";
import type { ProductCardData } from "@/lib/queries";
import { MrrBadge, Pill, ScorePill } from "./pills";
import { ProductLogo } from "./product-logo";
import { UpvoteButton } from "./upvote-button";

type Props = {
  product: ProductCardData;
  rank?: number;
  recentVotes?: number;
  showScore?: boolean;
  voted: boolean;
  viewerId?: string;
  fromTeam?: boolean;
};

export function ProductCard({ product: p, rank, recentVotes = 0, showScore, voted, viewerId, fromTeam }: Props) {
  return (
    <li className="relative flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-input sm:gap-4 sm:p-4">
      {rank !== undefined && (
        <span className="hidden w-5 text-center text-sm font-semibold text-muted-foreground tabular-nums sm:block">{rank}</span>
      )}
      <ProductLogo name={p.name} src={p.logoUrl} className="size-12 sm:size-14" />
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">
          <Link href={`/products/${p.slug}`} className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
            {p.name}
          </Link>
        </h3>
        <p className="text-sm text-pretty text-muted-foreground">{p.tagline}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {showScore && <ScorePill score={p.visibilityScore} />}
          {recentVotes > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand-ink tabular-nums">
              <TrendingUp aria-hidden className="size-3.5" />+{recentVotes} in 3h
            </span>
          )}
          {p.categories.map((c) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} className="relative z-10 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground">
              {c.name}
            </Link>
          ))}
          {p.discontinuedAt ? <Pill className="bg-amber-500/15 text-foreground">Discontinued</Pill> : p.siteStatus === "DOWN" && <Pill className="bg-amber-500/15 text-foreground">Website not answering</Pill>}
          {fromTeam && <Pill>From the {site.name} team</Pill>}
          <Pill>{priceLabel(p)}</Pill>
          <MrrBadge cents={p.mrrCents} currency={p.mrrCurrency} />
          {p.commentCount > 0 && (
            <span className="inline-flex items-center gap-1 px-1 text-xs text-muted-foreground tabular-nums">
              <MessageCircle aria-hidden className="size-3.5" />
              {p.commentCount}
              <span className="sr-only"> comments</span>
            </span>
          )}
        </div>
      </div>
      <UpvoteButton productId={p.id} name={p.name} count={p.voteCount} voted={voted} signedIn={Boolean(viewerId)} isOwner={viewerId === p.ownerId} />
    </li>
  );
}
