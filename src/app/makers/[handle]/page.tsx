import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { Stars } from "@/components/pills";
import { ProductList } from "@/components/product-list";
import { buttonVariants } from "@/components/ui/button";
import { UpdateItem } from "@/components/update-item";
import { UserAvatar } from "@/components/user-avatar";
import { getViewer } from "@/lib/auth";
import { absoluteUrl } from "@/lib/config";
import { plural } from "@/lib/format";
import { getMaker } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/makers/[handle]">): Promise<Metadata> {
  const maker = (await getMaker((await params).handle)) ?? notFound();
  const name = maker.name ?? maker.handle;
  return { title: name, description: maker.headline ?? `Products, updates and reviews by ${name}.`, alternates: { canonical: `/makers/${maker.handle}` } };
}

export default async function MakerPage({ params }: PageProps<"/makers/[handle]">) {
  const [maker, viewer] = await Promise.all([params.then((p) => getMaker(p.handle)), getViewer()]);
  if (!maker) notFound();
  const name = maker.name ?? maker.handle;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: { "@type": "Person", name, url: absoluteUrl(`/makers/${maker.handle}`), ...(maker.headline && { description: maker.headline }), ...(maker.website && { sameAs: [maker.website] }) },
  };
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="flex flex-wrap items-start gap-5">
        <UserAvatar name={maker.name} image={maker.image} className="size-20 text-xl" />
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-3xl font-bold">{name}</h1>
          {maker.headline && <p className="mt-1 text-muted-foreground">{maker.headline}</p>}
          <p className="mt-2 text-sm font-medium tabular-nums">
            {plural(maker.peerPoints, "Peer Point")}, {plural(maker.products.length, "product")}
            {maker.website && <>, <a href={maker.website} rel="noopener ugc" target="_blank" className="text-brand-ink hover:underline">{new URL(maker.website).hostname.replace(/^www\./, "")}</a></>}
          </p>
          {maker.bio && <p className="mt-4 max-w-prose whitespace-pre-line">{maker.bio}</p>}
        </div>
        {viewer?.id === maker.id && <Link href="/settings" className={buttonVariants({ variant: "outline" })}>Edit profile</Link>}
      </header>

      <section aria-labelledby="products">
        <h2 id="products" className="mb-4 text-xl font-bold">Products</h2>
        {maker.products.length ? <ProductList products={maker.products} showScore /> : <EmptyState title="Nothing launched yet" />}
      </section>
      {maker.updates.length > 0 && (
        <section aria-labelledby="updates">
          <h2 id="updates" className="mb-4 text-xl font-bold">Building in public</h2>
          <div className="space-y-6">{maker.updates.map((u) => <UpdateItem key={u.id} {...u} />)}</div>
        </section>
      )}
      {maker.reviews.length > 0 && (
        <section aria-labelledby="reviews">
          <h2 id="reviews" className="mb-4 text-xl font-bold">Reviews</h2>
          <ul className="space-y-5">
            {maker.reviews.map((r) => (
              <li key={r.id}>
                <p className="flex flex-wrap items-center gap-2 text-sm"><Link href={`/products/${r.product.slug}`} className="font-semibold hover:underline">{r.product.name}</Link><Stars value={r.rating} /></p>
                <p className="mt-1 max-w-prose text-sm whitespace-pre-line text-muted-foreground">{r.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
