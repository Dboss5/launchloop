"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { analyzeUrl, saveProduct } from "@/lib/actions";
import { FACTS } from "@/lib/buying-facts";
import { PLATFORMS, PRICING_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { FieldErrors, ProductInput } from "@/lib/validation";
import { Field } from "./field";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

type Pricing = ProductInput["pricingModel"];
export type FormValues = {
  url: string; name: string; tagline: string; description: string; logoUrl: string;
  pricingModel: Pricing; startingPrice: string; platforms: string[]; categories: string[];
  useCases: string; audiences: string; alternatives: string; media: string; launchAt: string;
  pricingUrl: string; integrations: string; paymentMethods: string[]; currencies: string[]; dataRegions: string[];
  safeguards: string[]; languages: string[]; teaser: boolean;
};

const EMPTY: FormValues = {
  url: "", name: "", tagline: "", description: "", logoUrl: "", pricingModel: "FREEMIUM", startingPrice: "",
  platforms: ["Web"], categories: [], useCases: "", audiences: "", alternatives: "", media: "", launchAt: "",
  pricingUrl: "", integrations: "", paymentMethods: [], currencies: [], dataRegions: [], safeguards: [], languages: [], teaser: true,
};

const commaList = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);
const lines = (text: string) => text.split(/\s+/).filter(Boolean);

type Props = {
  categories: { slug: string; name: string }[];
  today: string;
  product?: { id: string; values: FormValues; launched: boolean };
};

export function ProductForm({ categories, today, product }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [v, setV] = useState<FormValues>(product?.values ?? EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [ready, setReady] = useState(Boolean(product));
  const [reading, startReading] = useTransition();
  const [saving, startSaving] = useTransition();
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setV((prev) => ({ ...prev, [key]: value }));

  function autofill() {
    startReading(async () => {
      const result = await analyzeUrl(v.url);
      setReady(true);
      if (!result.ok) return void toast.error(result.error);
      const d = result.draft;
      setErrors({});
      setV((prev) => ({
        ...prev,
        name: d.name, tagline: d.tagline, description: d.description, logoUrl: d.logoUrl,
        pricingModel: d.pricingModel ?? prev.pricingModel,
        startingPrice: d.startingPrice === null ? "" : String(d.startingPrice),
        platforms: d.platforms, categories: d.categories, media: d.media.join("\n"),
        useCases: d.useCases.join(", "), audiences: d.audiences.join(", "), alternatives: d.alternatives.join(", "),
      }));
      toast.success(result.usedAi ? "Draft ready. Check the details before you launch." : "We copied what the page says about itself. Fill in the rest below.");
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startSaving(async () => {
      const result = await saveProduct(
        {
          url: v.url, name: v.name, tagline: v.tagline, description: v.description, logoUrl: v.logoUrl.trim(),
          pricingModel: v.pricingModel, startingPrice: v.startingPrice.trim() ? Number(v.startingPrice) : null,
          platforms: v.platforms as ProductInput["platforms"], categories: v.categories,
          useCases: commaList(v.useCases), audiences: commaList(v.audiences), alternatives: commaList(v.alternatives),
          media: lines(v.media), launchAt: v.launchAt || null, teaser: v.teaser,
          pricingUrl: v.pricingUrl.trim(), integrations: commaList(v.integrations),
          paymentMethods: v.paymentMethods, currencies: v.currencies, dataRegions: v.dataRegions, safeguards: v.safeguards, languages: v.languages,
        } as ProductInput,
        product?.id,
      );
      if (result.ok) {
        toast.success(product ? "Changes saved." : "Your product is submitted.");
        return router.push(`/products/${result.slug}`);
      }
      setErrors(result.fields ?? {});
      toast.error(result.error);
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    });
  }

  const field = (key: keyof FormValues) => ({ id: key, "aria-describedby": `${key}-note`, "aria-invalid": Boolean(errors[key]) });
  const text = (key: "url" | "name" | "tagline" | "logoUrl" | "startingPrice" | "useCases" | "audiences" | "alternatives" | "launchAt" | "pricingUrl" | "integrations") => ({
    ...field(key), value: v[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
  });

  return (
    <form ref={form} onSubmit={submit} noValidate className="space-y-8">
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <Field id="url" label="Product URL" error={errors.url} hint="We read the page and draft the listing. You check it before it goes live.">
          <div className="flex gap-2 max-sm:flex-col">
            <Input type="url" inputMode="url" placeholder="https://yourproduct.com" {...text("url")} />
            <Button type="button" className="h-10 bg-tech hover:bg-tech/90" onClick={autofill} disabled={reading || !v.url.trim()}>
              <Sparkles aria-hidden /> {reading ? "Reading the page…" : "Auto-fill"}
            </Button>
          </div>
        </Field>
        {!ready && <Button type="button" variant="link" className="px-0 text-brand-ink" onClick={() => setReady(true)}>Fill it in myself</Button>}
      </section>

      {ready && (
        <fieldset disabled={reading} className="space-y-8 disabled:opacity-60">
          <Section title="The basics">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="name" label="Name" error={errors.name}><Input {...text("name")} maxLength={60} /></Field>
              <Field id="logoUrl" label="Logo address" error={errors.logoUrl} hint="A square image. Leave empty for a letter tile."><Input type="url" placeholder="https://" {...text("logoUrl")} /></Field>
            </div>
            <Field id="tagline" label="Tagline" error={errors.tagline} hint={`${v.tagline.length} of 80 characters. Say what it does.`}><Input {...text("tagline")} maxLength={80} /></Field>
            <Field id="description" label="Description" error={errors.description} hint="What it does, who it's for and what makes it different.">
              <Textarea {...field("description")} rows={6} maxLength={3000} value={v.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <Chips legend="Categories" note="Pick up to 3." error={errors.categories} options={categories.map((c) => [c.slug, c.name])} selected={v.categories} onChange={(next) => set("categories", next)} max={3} />
          </Section>

          <Section title="Who it fits">
            <Chips legend="Platforms" error={errors.platforms} options={PLATFORMS.map((p) => [p, p])} selected={v.platforms} onChange={(next) => set("platforms", next)} />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="pricingModel" label="Pricing" error={errors.pricingModel}>
                <select {...field("pricingModel")} value={v.pricingModel} onChange={(e) => set("pricingModel", e.target.value as Pricing)} className="h-10 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
                  {Object.entries(PRICING_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </Field>
              <Field id="startingPrice" label="Lowest paid price, in US dollars" error={errors.startingPrice} hint="Monthly for subscriptions. Leave empty if there isn't one.">
                <Input inputMode="decimal" {...text("startingPrice")} />
              </Field>
            </div>
            <Field id="pricingUrl" label="Pricing page" error={errors.pricingUrl} hint="We visit it daily and show whether the price still matches. Leave empty to use your home page."><Input type="url" placeholder="https://yourproduct.com/pricing" {...text("pricingUrl")} /></Field>
            <Field id="useCases" label="Use cases" error={errors.useCases} hint="Separate with commas."><Input placeholder="Invoice reminders, Cash flow tracking" {...text("useCases")} /></Field>
            <Field id="audiences" label="Who it's for" error={errors.audiences} hint="Separate with commas."><Input placeholder="Freelancers, Small agencies" {...text("audiences")} /></Field>
            <Field id="alternatives" label="Alternatives" error={errors.alternatives} hint="Products people might compare you with. Listed ones appear in your comparison table."><Input {...text("alternatives")} /></Field>
          </Section>

          <Section title="What buyers ask first">
            <p className="-mt-3 text-sm text-muted-foreground">All optional. Anything you skip is shown as not answered, and can&apos;t match a buyer who needs it.</p>
            <Field id="integrations" label="Works with" error={errors.integrations} hint="Separate with commas."><Input placeholder="Slack, Google Sheets, Zapier" {...text("integrations")} /></Field>
            {FACTS.flatMap(({ key, label, options }) => (options && key !== "integrations" ? [
              <Chips key={key} legend={label} error={errors[key]} options={options.map((o) => [o, o])} selected={v[key]} onChange={(next) => set(key, next)} />,
            ] : []))}
          </Section>

          <Section title="Images and video">
            <Field id="media" label="Addresses, one per line" error={errors.media} hint="Up to 8. Images, MP4 files, or YouTube, Vimeo and Loom links.">
              <Textarea {...field("media")} rows={4} value={v.media} onChange={(e) => set("media", e.target.value)} className="font-mono text-sm" />
            </Field>
          </Section>

          {!product?.launched && (
            <Section title="Launch day">
              <Field id="launchAt" label="Date" error={errors.launchAt} hint="Leave empty to launch now. Later dates open at midnight UTC and get the full day on the board.">
                <Input type="date" min={today} className="sm:max-w-52" {...text("launchAt")} />
              </Field>
              {v.launchAt > today && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={v.teaser} onChange={(e) => set("teaser", e.target.checked)} className="mt-0.5 accent-primary" />
                  <span>Show it on Upcoming until then, so people can follow it before launch.</span>
                </label>
              )}
            </Section>
          )}
          <Button type="submit" size="lg" disabled={saving}>{saving ? "Saving…" : product ? "Save changes" : v.launchAt && v.launchAt > today ? "Schedule launch" : "Launch now"}</Button>
        </fieldset>
      )}
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 rounded-xl border bg-card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

type ChipsProps = { legend: string; note?: string; error?: string; options: (readonly [string, string])[]; selected: string[]; onChange: (next: string[]) => void; max?: number };

function Chips({ legend, note, error, options, selected, onChange, max = Infinity }: ChipsProps) {
  return (
    <fieldset aria-invalid={Boolean(error)} tabIndex={-1} className="outline-none">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => {
          const on = selected.includes(value);
          return (
            <label key={value} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50", on ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-foreground", !on && selected.length >= max && "cursor-not-allowed opacity-50")}>
              <input type="checkbox" className="sr-only" checked={on} disabled={!on && selected.length >= max} onChange={() => onChange(on ? selected.filter((s) => s !== value) : [...selected, value])} />
              {label}
            </label>
          );
        })}
      </div>
      {(error || note) && <p className={`mt-2 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>{error ?? note}</p>}
    </fieldset>
  );
}
