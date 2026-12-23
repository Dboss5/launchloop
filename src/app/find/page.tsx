import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ProductLogo } from "@/components/product-logo";
import { Button } from "@/components/ui/button";
import { CURRENCIES, DATA_REGIONS, PAYMENT_METHODS, SAFEGUARDS } from "@/lib/buying-facts";
import { PLATFORMS, plural, priceLabel } from "@/lib/format";
import { hasNeed, type Match, type Verdict } from "@/lib/match";
import { parseNeed } from "@/lib/need";
import { findMatches, type ProductCardData } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Find a match",
  description: "Say what you need and get up to three products, with a reason for each requirement.",
  alternates: { canonical: "/find" },
};

const control = "h-10 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default async function Find({ searchParams }: PageProps<"/find">) {
  const query = await searchParams;
  const need = parseNeed(query);
  const asked = hasNeed(need);
  const result = asked ? await findMatches(need) : null;
  const extras = Boolean(need.worksWith || need.region || need.pay || need.currency || need.safeguards?.length);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Find a match</h1>
      <p className="mt-2 text-muted-foreground">Say what you need. You get up to three products, with a reason for every requirement.</p>

      <form action="/find" key={JSON.stringify(query)} className="mt-6 space-y-4 rounded-xl border bg-card p-5">
        <label className="block text-sm font-semibold">
          What should it do?
          <input name="need" defaultValue={need.text} maxLength={200} placeholder="Chase late invoices" className={`${control} mt-1.5 font-normal`} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Most you&apos;ll pay a month, in US dollars
            <input name="budget" type="number" min={0} step="any" inputMode="decimal" defaultValue={need.budget} placeholder="0 for free only" className={`${control} mt-1.5 font-normal`} />
          </label>
          <Choice name="platform" label="Where will you use it?" any="Anywhere" options={PLATFORMS} value={need.platform} />
        </div>
        <details open={extras} className="group">
          <summary className="cursor-pointer text-sm font-semibold text-tech-ink">More requirements</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Works with
              <input name="works_with" defaultValue={need.worksWith} maxLength={60} placeholder="Slack" className={`${control} mt-1.5 font-normal`} />
            </label>
            <Choice name="region" label="Data stored in" any="Anywhere" options={DATA_REGIONS} value={need.region} />
            <Choice name="pay" label="Pay by" any="Any method" options={PAYMENT_METHODS} value={need.pay} />
            <Choice name="currency" label="Billed in" any="Any currency" options={CURRENCIES} value={need.currency} />
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-semibold">Must have</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {SAFEGUARDS.map((s) => (
                  <label key={s} className="flex items-center gap-2 text-sm"><input type="checkbox" name="safeguards" value={s} defaultChecked={need.safeguards?.includes(s)} className="accent-primary" /> {s}</label>
                ))}
              </div>
            </fieldset>
          </div>
        </details>
        <Button type="submit" size="lg">Find matches</Button>
      </form>

      {result && (
        <section aria-labelledby="matches" className="mt-10">
          <h2 id="matches" className="text-xl font-bold" role="status">
            {result.matches.length ? `${plural(Math.min(3, result.matches.length), "match", "matches")} for you` : "Nothing meets every requirement"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Compared {plural(result.considered, "product")}. Fit comes first, and activity only breaks ties. <Link href="/how-it-works#matching" className="underline underline-offset-2 hover:text-foreground">How matching works</Link>
          </p>
          {result.matches.length > 0 && <Matches items={result.matches.slice(0, 3)} />}
          {!result.matches.length && !result.near.length && (
            <div className="mt-4"><EmptyState title="We don't list anything like that yet">Try fewer or simpler words, or <Link href="/discover" className="font-semibold text-brand-ink hover:underline">browse everything</Link>.</EmptyState></div>
          )}
          {!result.matches.length && result.near.length > 0 && (
            <>
              <h3 className="mt-6 font-semibold">These miss one requirement</h3>
              <Matches items={result.near.slice(0, 3)} />
            </>
          )}
        </section>
      )}
    </div>
  );
}

function Choice({ name, label, any, options, value }: { name: string; label: string; any: string; options: readonly string[]; value?: string }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <select name={name} defaultValue={value ?? ""} className={`${control} mt-1.5 font-normal`}>
        <option value="">{any}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}

const MARK: Record<Verdict, { Icon: typeof CircleCheck; color: string; label: string }> = {
  yes: { Icon: CircleCheck, color: "text-verified-ink", label: "Yes" },
  no: { Icon: CircleAlert, color: "text-destructive", label: "No" },
  unknown: { Icon: CircleHelp, color: "text-muted-foreground", label: "Not known" },
};

function Matches({ items }: { items: Match<ProductCardData>[] }) {
  return (
    <ol className="mt-4 space-y-3">
      {items.map(({ product: p, reasons }) => (
        <li key={p.id} className="rounded-xl border bg-card p-5">
          <div className="flex items-start gap-4">
            <ProductLogo name={p.name} src={p.logoUrl} className="size-12" />
            <div className="min-w-0">
              <h3 className="font-semibold"><Link href={`/products/${p.slug}`} className="hover:underline">{p.name}</Link></h3>
              <p className="text-sm text-pretty text-muted-foreground">{p.tagline}</p>
              <p className="mt-1 text-sm font-medium">{priceLabel(p)}</p>
            </div>
          </div>
          {reasons.length > 0 && (
            <ul className="mt-4 grid gap-x-6 gap-y-2.5 border-t pt-4 text-sm sm:grid-cols-2">
              {reasons.map((r) => {
                const { Icon, color, label } = MARK[r.verdict];
                return (
                  <li key={r.need} className="flex gap-2">
                    <Icon aria-label={label} className={`mt-0.5 size-4 shrink-0 ${color}`} />
                    <span><span className="font-medium">{r.need}</span><span className="block text-muted-foreground">{r.detail}</span></span>
                  </li>
                );
              })}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
