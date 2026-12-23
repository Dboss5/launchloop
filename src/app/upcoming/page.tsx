import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { FollowButton } from "@/components/follow-button";
import { ProductLogo } from "@/components/product-logo";
import { buttonVariants } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { plural } from "@/lib/format";
import { followedIds, upcomingProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Upcoming launches", description: "Products launching soon. Follow one to see it on the day.", alternates: { canonical: "/upcoming" } };

export default async function Upcoming() {
  const [products, viewer] = await Promise.all([upcomingProducts(), getViewer()]);
  const followed = await followedIds(viewer?.id, products.map((p) => p.id));
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Upcoming launches</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Follow a product and it shows in your Following list on launch day.</p>
      {products.length ? (
        <ol className="space-y-2.5">
          {products.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
              <ProductLogo name={p.name} src={p.logoUrl} className="size-12" />
              <div className="min-w-0 flex-1 basis-52">
                <h2 className="font-semibold"><Link href={`/products/${p.slug}`} className="hover:underline">{p.name}</Link></h2>
                <p className="text-sm text-pretty text-muted-foreground">{p.tagline}</p>
                <p className="mt-1 text-sm tabular-nums">
                  <time dateTime={p.launchAt.toISOString()} className="font-medium">{p.launchAt.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</time>
                  {p._count.follows > 0 && <span className="text-muted-foreground">, {plural(p._count.follows, "follower")}</span>}
                </p>
              </div>
              {viewer?.id !== p.ownerId && <FollowButton productId={p.id} name={p.name} following={followed.has(p.id)} signedIn={Boolean(viewer)} upcoming />}
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState title="Nothing scheduled yet">
          Pick a launch date when you submit, and people can follow your product before it opens.
          <p className="mt-4"><Link href="/submit" className={buttonVariants()}>Submit product</Link></p>
        </EmptyState>
      )}
    </div>
  );
}
