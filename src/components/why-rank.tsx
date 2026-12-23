import Link from "next/link";
import { db } from "@/lib/db";
import { scoreParts, type ScorePart } from "@/lib/ranking";

const LABELS: [ScorePart, string][] = [
  ["votes", "Upvotes"],
  ["comments", "Comments from other people"],
  ["reviews", "Reviews"],
  ["updates", "Updates from the maker"],
  ["visits", "Visits to the website"],
];

/** Splits the score into where it came from. The same SQL produces both, so they can't drift apart. */
export async function WhyRank({ productId, score, ranked }: { productId: string; score: number; ranked: boolean }) {
  const parts = await scoreParts(await db(), productId);
  const total = LABELS.reduce((sum, [key]) => sum + parts[key], 0);
  return (
    <details className="group rounded-xl border bg-card p-5 text-sm">
      <summary className="cursor-pointer font-semibold">Why it scores {Math.round(score)} out of 100</summary>
      {total > 0 ? (
        <dl className="mt-3 space-y-1.5">
          {LABELS.map(([key, label]) => (
            <div key={key} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium tabular-nums">{Math.round((parts[key] / total) * 100)}%</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-muted-foreground">Nobody has voted, reviewed or visited yet.</p>
      )}
      <p className="mt-3 text-muted-foreground">
        Everything counts half as much after 30 days. Payment plays no part, and there is nothing to buy.
        {!ranked && " This listing is closed, so it isn't ranked."}
      </p>
      <Link href="/how-it-works#ranking" className="mt-2 inline-block font-medium text-tech-ink hover:underline">Ranking rules</Link>
    </details>
  );
}
