import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireViewer } from "@/lib/auth";
import { dailyResults, getProduct, isLive } from "@/lib/queries";

export const metadata: Metadata = { title: "Results", robots: { index: false } };

export default async function Results({ params }: PageProps<"/products/[slug]/results">) {
  const { slug } = await params;
  const viewer = await requireViewer(`/products/${slug}/results`);
  const p = await getProduct(slug);
  if (!p || !isLive(p) || (p.ownerId !== viewer.id && !viewer.isAdmin)) notFound();
  const { rows, views, visits, votes, follows } = await dailyResults(p.id);
  const active = rows.filter((r) => r.views || r.visits).reverse();
  const n = (value: number) => value.toLocaleString("en-US");
  const totals = [["Saw the listing", views], ["Visited your site", visits], ["Upvoted", votes], ["Followed", follows]] as const;

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm"><Link href={`/products/${slug}`} className="text-muted-foreground hover:text-foreground">Back to {p.name}</Link></p>
      <h1 className="mt-1 text-3xl font-bold">Results for {p.name}</h1>
      <p className="mt-2 text-muted-foreground">The last 30 days. One person counts once a day, and known bots aren&apos;t counted.</p>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-4">
        {totals.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end bg-card p-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{n(value)}</dd>
          </div>
        ))}
      </dl>
      {views >= 20 && <p className="mt-3 text-sm">{Math.min(100, Math.round((visits / views) * 100))} of every 100 daily views led to a visit.</p>}
      <h2 className="mt-10 text-xl font-bold">Day by day</h2>
      {active.length ? (
        <table className="mt-3 w-full text-left text-sm tabular-nums">
          <thead><tr className="border-b text-muted-foreground"><th scope="col" className="py-2 font-medium">Day (UTC)</th><th scope="col" className="py-2 text-right font-medium">Views</th><th scope="col" className="py-2 text-right font-medium">Visits</th></tr></thead>
          <tbody>
            {active.map((r) => (
              <tr key={r.day.toISOString()} className="border-b">
                <th scope="row" className="py-2 font-normal">{r.day.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })}</th>
                <td className="py-2 text-right">{n(r.views)}</td>
                <td className="py-2 text-right">{n(r.visits)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Nothing yet.</p>
      )}
      <p className="mt-6 text-sm text-muted-foreground">The number of visits also shows on your listing, so buyers and other makers can judge what a listing here is worth.</p>
    </div>
  );
}
