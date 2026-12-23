import { BadgeCheck, Radar, Star } from "lucide-react";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

const pill = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap";

export function Pill({ className, ...props }: React.ComponentProps<"span">) {
  return <span className={cn(pill, "bg-muted text-muted-foreground", className)} {...props} />;
}

export function MrrBadge({ cents, currency }: { cents: number | null; currency: string | null }) {
  if (!cents || !currency) return null;
  return (
    <span className={cn(pill, "bg-verified/12 text-verified-ink")} title="Checked against the maker's Stripe account">
      <BadgeCheck aria-hidden className="size-3.5" />
      {money(Math.floor(cents / 100) * 100, currency)} MRR
    </span>
  );
}

export function ScorePill({ score }: { score: number }) {
  return (
    <span className={cn(pill, "bg-tech/10 text-tech-ink tabular-nums dark:bg-tech/20")} title="Visibility score, out of 100">
      <Radar aria-hidden className="size-3.5" />
      <span className="sr-only">Visibility score </span>
      {Math.round(score)}
    </span>
  );
}

export function MakerBadge() {
  return <span className={cn(pill, "bg-brand/12 text-brand-ink")}>Maker</span>;
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} role="img" aria-label={`${Number(value.toFixed(1))} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn("size-4", n <= Math.round(value) ? "fill-amber-500 text-amber-500" : "text-input")} />
      ))}
    </span>
  );
}
