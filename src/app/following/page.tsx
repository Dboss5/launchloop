import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { MarkSeen } from "@/components/mark-seen";
import { ProductLogo } from "@/components/product-logo";
import { buttonVariants } from "@/components/ui/button";
import { requireViewer } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { followedProducts, followFeed } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Following", robots: { index: false } };

export default async function Following() {
  const viewer = await requireViewer("/following");
  const [products, events] = await Promise.all([followedProducts(viewer.id), followFeed(viewer.id)]);
  return (
    <div className="mx-auto max-w-3xl">
      <MarkSeen />
      <h1 className="text-3xl font-bold">Following</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Price changes, updates, launches and closures from products you follow.</p>
      {!products.length ? (
        <EmptyState title="You're not following anything yet">
          Follow a product to hear when its price changes or it shuts down.
          <p className="mt-4"><Link href="/discover" className={buttonVariants()}>Browse products</Link></p>
        </EmptyState>
      ) : (
        <>
          <ul className="flex flex-wrap gap-2">
            {products.map((p) => (
              <li key={p.id}>
                <Link href={`/products/${p.slug}`} className="flex items-center gap-2 rounded-lg border bg-card py-1.5 pr-3 pl-1.5 text-sm font-medium hover:border-foreground"><ProductLogo name={p.name} src={p.logoUrl} className="size-7 rounded-md text-sm" />{p.name}</Link>
              </li>
            ))}
          </ul>
          <h2 className="mt-8 mb-3 text-xl font-bold">What changed</h2>
          {events.length ? (
            <ol className="divide-y rounded-xl border bg-card">
              {events.map((e) => (
                <li key={e.id} className="p-4 text-sm">
                  <p className="text-muted-foreground">
                    <Link href={`/products/${e.product.slug}`} className="font-semibold text-foreground hover:underline">{e.product.name}</Link>, <time dateTime={e.at.toISOString()}>{timeAgo(e.at)}</time>
                    {e.at > viewer.followingSeenAt && <span className="ml-2 rounded-full bg-brand/12 px-2 py-0.5 text-xs font-medium text-brand-ink">New</span>}
                  </p>
                  <p className="mt-0.5 font-semibold">{e.title}</p>
                  {e.body && <p className="mt-0.5 line-clamp-3 text-pretty text-muted-foreground">{e.body}</p>}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="Nothing has changed since you followed them" />
          )}
        </>
      )}
    </div>
  );
}
