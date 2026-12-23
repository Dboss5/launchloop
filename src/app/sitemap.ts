import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/config";
import { db } from "@/lib/db";
import { getCategories } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const prisma = await db();
  const live = { hidden: false, launchAt: { lte: new Date() } };
  const [products, makers, categories] = await Promise.all([
    prisma.product.findMany({ where: live, select: { slug: true, updatedAt: true }, orderBy: { launchAt: "desc" }, take: 40_000 }),
    prisma.user.findMany({ where: { products: { some: live } }, select: { handle: true }, take: 9_000 }),
    getCategories(),
  ]);
  return [
    ...["/", "/leaderboard", "/discover", "/find", "/upcoming", "/how-it-works", "/updates", "/makers", "/developers"].map((path) => ({ url: absoluteUrl(path) })),
    ...categories.map((c) => ({ url: absoluteUrl(`/categories/${c.slug}`) })),
    ...products.map((p) => ({ url: absoluteUrl(`/products/${p.slug}`), lastModified: p.updatedAt })),
    ...makers.map((m) => ({ url: absoluteUrl(`/makers/${m.handle}`) })),
  ];
}
