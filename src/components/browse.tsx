import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ProductList } from "@/components/product-list";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Category } from "@/generated/prisma/client";
import { PLATFORMS, PRICING_LABELS, plural } from "@/lib/format";
import { parseFilters, SORT_LABELS, type RawQuery } from "@/lib/filters";
import { searchProducts } from "@/lib/queries";

const PAGE_SIZE = 20;
const selectClass = "h-10 rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:w-full";

type Props = { action: string; query: RawQuery; categories?: Category[]; category?: string };

export async function Browse({ action, query, categories, category }: Props) {
  const filters = parseFilters({ ...query, ...(category && { category }) });
  const page = Math.min(500, Math.max(1, Number.parseInt(String(query.page ?? "1"), 10) || 1));
  const { items, total } = await searchProducts({ ...filters, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE });
  const pages = Math.ceil(total / PAGE_SIZE);
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    for (const key of ["q", "category", "pricing", "platform", "sort"] as const) {
      if (typeof query[key] === "string" && query[key]) params.set(key, query[key]);
    }
    params.set("page", String(n));
    return `${action}?${params}`;
  };

  return (
    <>
      <form action={action} key={JSON.stringify(query)} className="mt-6 flex flex-wrap items-center gap-2">
        <input type="search" name="q" defaultValue={filters.q} aria-label="Search" placeholder="Search by name, use or alternative" className={`${selectClass} min-w-0 flex-1 sm:min-w-60`} />
        {categories && (
          <select name="category" defaultValue={filters.category ?? ""} aria-label="Category" className={selectClass}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        )}
        <select name="pricing" defaultValue={filters.pricing ?? ""} aria-label="Pricing" className={selectClass}>
          <option value="">Any price</option>
          {Object.entries(PRICING_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select name="platform" defaultValue={filters.platform ?? ""} aria-label="Platform" className={selectClass}>
          <option value="">Any platform</option>
          {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select name="sort" defaultValue={filters.sort} aria-label="Sort by" className={selectClass}>
          {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <Button type="submit" variant="outline" className="h-10 max-sm:w-full">Apply</Button>
      </form>
      <p className="mt-6 mb-3 text-sm text-muted-foreground" role="status">{plural(total, "product")}{filters.q && ` matching “${filters.q}”`}</p>
      {items.length ? (
        <ProductList products={items} showScore={filters.sort === "visibility"} />
      ) : (
        <EmptyState title="Nothing matches">Try fewer filters, or <Link href={action} className="font-semibold text-brand-ink hover:underline">start over</Link>.</EmptyState>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-3 text-sm tabular-nums">
          {page > 1 && <Link href={pageHref(page - 1)} className={buttonVariants({ variant: "outline" })}>Previous</Link>}
          <span className="text-muted-foreground">Page {page} of {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)} className={buttonVariants({ variant: "outline" })}>Next</Link>}
        </nav>
      )}
    </>
  );
}
