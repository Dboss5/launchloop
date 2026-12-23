import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Browse } from "@/components/browse";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

async function find(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug, name, description } = await find((await params).slug);
  return { title: `Best ${name} products`, description, alternates: { canonical: `/categories/${slug}` } };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/categories/[slug]">) {
  const category = await find((await params).slug);
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-bold">{category.name}</h1>
      <p className="mt-1 text-muted-foreground">{category.description}</p>
      <Browse action={`/categories/${category.slug}`} query={await searchParams} category={category.slug} />
    </div>
  );
}
