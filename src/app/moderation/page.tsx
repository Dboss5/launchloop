import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { getViewer } from "@/lib/auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hidden listings", robots: { index: false } };

export default async function Moderation() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) notFound();
  const prisma = await db();
  const hidden = await prisma.product.findMany({ where: { hidden: true }, orderBy: [{ appeal: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }], take: 200 });
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Hidden listings</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Listings whose maker has answered come first.</p>
      {hidden.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {hidden.map((p) => (
            <li key={p.id} className="p-4 text-sm">
              <Link href={`/products/${p.slug}`} className="font-semibold hover:underline">{p.name}</Link>
              <p className="mt-1 text-muted-foreground">Reason: {p.hiddenReason ?? "None given"}</p>
              {p.appeal && <p className="mt-1 whitespace-pre-line"><span className="font-semibold">Maker:</span> {p.appeal}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing is hidden" />
      )}
    </div>
  );
}
