import type { Metadata } from "next";
import Link from "next/link";
import { Browse } from "@/components/browse";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Discover products",
  description: "Search and filter every product by category, price and platform.",
  alternates: { canonical: "/discover" },
};

export default async function Discover({ searchParams }: PageProps<"/discover">) {
  const [query, categories] = await Promise.all([searchParams, getCategories()]);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-bold">Discover</h1>
      <ul className="mt-4 flex flex-wrap gap-2">
        {categories.filter((c) => c._count.products).map((c) => (
          <li key={c.slug}>
            <Link href={`/categories/${c.slug}`} className="inline-block rounded-full border bg-card px-3 py-1.5 text-sm font-medium hover:border-brand hover:text-brand-ink">
              {c.name} <span className="text-muted-foreground tabular-nums">{c._count.products}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Browse action="/discover" query={query} categories={categories} />
    </div>
  );
}
