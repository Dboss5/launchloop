import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { MrrBadge } from "@/components/pills";
import { ProductLogo } from "@/components/product-logo";
import { buttonVariants } from "@/components/ui/button";
import { timeAgo } from "@/lib/format";
import { recentUpdates } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Build in public", description: "Changelogs and milestones from makers, as they happen.", alternates: { canonical: "/updates" } };

const PAGE = 20;

export default async function Updates({ searchParams }: PageProps<"/updates">) {
  const page = Math.min(500, Math.max(1, Number.parseInt(String((await searchParams).page ?? "1"), 10) || 1));
  const rows = await recentUpdates(PAGE + 1, (page - 1) * PAGE);
  const updates = rows.slice(0, PAGE);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold">Build in public</h1>
      <p className="mt-1 mb-6 text-muted-foreground">Changelogs and milestones, straight from the people shipping them.</p>
      {updates.length ? (
        <ol className="space-y-3">
          {updates.map((u) => (
            <li key={u.id} className="flex gap-4 rounded-xl border bg-card p-4">
              <ProductLogo name={u.product.name} src={u.product.logoUrl} className="size-11 rounded-lg" />
              <article className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <Link href={`/products/${u.product.slug}`} className="font-semibold text-foreground hover:underline">{u.product.name}</Link>
                  <span>{u.kind === "MILESTONE" ? "Milestone" : "Changelog"}, {timeAgo(u.createdAt)}</span>
                  {u.kind === "MILESTONE" && <MrrBadge cents={u.product.mrrCents} currency={u.product.mrrCurrency} />}
                </p>
                <h2 className="mt-1 font-semibold">{u.title}</h2>
                <p className="mt-1 text-sm text-pretty whitespace-pre-line">{u.body}</p>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState title="No updates yet">Makers can post from their product page.</EmptyState>
      )}
      <nav aria-label="Pages" className="mt-6 flex justify-center gap-3">
        {page > 1 && <Link href={`/updates?page=${page - 1}`} className={buttonVariants({ variant: "outline" })}>Newer</Link>}
        {rows.length > PAGE && <Link href={`/updates?page=${page + 1}`} className={buttonVariants({ variant: "outline" })}>Older</Link>}
      </nav>
    </div>
  );
}
