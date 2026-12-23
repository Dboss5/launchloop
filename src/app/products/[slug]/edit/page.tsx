import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/product-form";
import { requireViewer } from "@/lib/auth";
import { isoDay } from "@/lib/periods";
import { getCategories, getProduct } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit listing", robots: { index: false } };

export default async function EditProduct({ params }: PageProps<"/products/[slug]/edit">) {
  const { slug } = await params;
  const viewer = await requireViewer(`/products/${slug}/edit`);
  const [p, categories] = await Promise.all([getProduct(slug), getCategories()]);
  if (!p || p.ownerId !== viewer.id) notFound();
  const now = new Date();
  const launched = p.launchAt <= now;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-3xl font-bold">Edit {p.name}</h1>
      <ProductForm
        categories={categories}
        today={isoDay(now)}
        product={{
          id: p.id,
          launched,
          values: {
            url: p.url, name: p.name, tagline: p.tagline, description: p.description, logoUrl: p.logoUrl ?? "",
            pricingModel: p.pricingModel, startingPrice: p.startingPriceCents === null ? "" : String(p.startingPriceCents / 100),
            platforms: p.platforms, categories: p.categories.map((c) => c.slug),
            useCases: p.useCases.join(", "), audiences: p.audiences.join(", "), alternatives: p.alternatives.join(", "),
            media: p.media.map((m) => m.url).join("\n"), launchAt: launched ? "" : isoDay(p.launchAt), teaser: p.teaser,
            pricingUrl: p.pricingUrl ?? "", integrations: p.integrations.join(", "),
            paymentMethods: p.paymentMethods, currencies: p.currencies, dataRegions: p.dataRegions, safeguards: p.safeguards, languages: p.languages,
          },
        }}
      />
    </div>
  );
}
