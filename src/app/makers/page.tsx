import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { UserAvatar } from "@/components/user-avatar";
import { plural } from "@/lib/format";
import { DAILY_LIMIT, POINT_RULES } from "@/lib/points";
import { topMakers } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Makers", description: "The people building and reviewing products here.", alternates: { canonical: "/makers" } };

export default async function Makers() {
  const makers = await topMakers(50);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div>
        <h1 className="text-3xl font-bold">Makers</h1>
        <p className="mt-1 mb-6 text-muted-foreground">Ranked by Peer Points, which you earn by helping each other.</p>
        {makers.length ? (
          <ol className="divide-y rounded-xl border bg-card">
            {makers.map((m, i) => (
              <li key={m.id}>
                <Link href={`/makers/${m.handle}`} className="flex items-center gap-4 px-4 py-3 hover:bg-muted">
                  <span className="w-5 text-center text-sm font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
                  <UserAvatar name={m.name} image={m.image} className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.name ?? m.handle}</span>
                    <span className="block truncate text-sm text-muted-foreground">{m.headline ?? `${plural(m._count.reviews, "review")}, ${plural(m._count.products, "product")}`}</span>
                  </span>
                  <span className="text-right font-semibold tabular-nums">{m.peerPoints}<span className="block text-xs font-normal text-muted-foreground">points</span></span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="No points earned yet">Review a product to be the first.</EmptyState>
        )}
      </div>
      <aside>
        <section className="rounded-xl border bg-card p-5 text-sm">
          <h2 className="text-base font-semibold">How to earn points</h2>
          <dl className="mt-3 space-y-2">
            {Object.values(POINT_RULES).map((r) => (
              <div key={r.label} className="flex justify-between gap-4">
                <dt>{r.label}</dt>
                <dd className="font-semibold tabular-nums">{r.points}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-muted-foreground">
            Reviews need {POINT_RULES.review.minLength} characters and comments {POINT_RULES.comment.minLength}. Each kind counts up to {DAILY_LIMIT} times a day. Commenting on your own product earns nothing.
          </p>
        </section>
      </aside>
    </div>
  );
}
