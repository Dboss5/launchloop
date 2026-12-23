import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { LinkTabs } from "@/components/link-tabs";
import { ProductList } from "@/components/product-list";
import { buttonVariants } from "@/components/ui/button";
import { isoDay, parseDay, parsePeriod, periodLabel, periodRange } from "@/lib/periods";
import { launchBoard, searchProducts } from "@/lib/queries";
import { HALF_LIFE_DAYS, VELOCITY_WEIGHT, VELOCITY_WINDOW_HOURS } from "@/lib/scoring";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Leaderboard",
  description: "The best launches by day, week and month, and the products that stay active long after launch.",
  alternates: { canonical: "/leaderboard" },
};

export default async function Leaderboard({ searchParams }: PageProps<"/leaderboard">) {
  const query = await searchParams;
  const sustained = query.board === "visibility";
  const period = parsePeriod(query.period);
  const day = parseDay(query.date);
  const { start, end } = periodRange(period, day);
  const products = sustained ? (await searchProducts({ sort: "visibility", take: 50 })).items : await launchBoard(period, day);
  const link = (date: Date) => `/leaderboard?period=${period}&date=${isoDay(date)}`;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Leaderboard</h1>
      <div className="mt-5 overflow-x-auto pb-1">
        <LinkTabs
          label="Board"
          items={[
            { href: "/leaderboard", label: "Daily", active: !sustained && period === "daily" },
            { href: "/leaderboard?period=weekly", label: "Weekly", active: !sustained && period === "weekly" },
            { href: "/leaderboard?period=monthly", label: "Monthly", active: !sustained && period === "monthly" },
            { href: "/leaderboard?board=visibility", label: "All-time visibility", active: sustained },
          ]}
        />
      </div>

      {sustained ? (
        <p className="mt-5 max-w-prose text-sm text-muted-foreground">
          The visibility score runs from 0 to 100. Upvotes, comments, reviews, maker updates and website visits all add to it, and each one fades by half every {HALF_LIFE_DAYS} days. Keep shipping and you keep your place.
        </p>
      ) : (
        <>
          <div className="mt-5 flex items-center justify-between gap-2">
            <Link href={link(new Date(start.getTime() - 1))} aria-label="Earlier" className={buttonVariants({ variant: "outline", size: "icon" })}><ChevronLeft /></Link>
            <h2 className="text-lg font-semibold">{periodLabel(period, start)}</h2>
            {end <= new Date() ? (
              <Link href={link(end)} aria-label="Later" className={buttonVariants({ variant: "outline", size: "icon" })}><ChevronRight /></Link>
            ) : (
              <span className="size-9" />
            )}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Ranked by upvotes, plus {VELOCITY_WEIGHT} extra for each one from the last {VELOCITY_WINDOW_HOURS} hours. Days run on UTC.
          </p>
        </>
      )}
      <div className="mt-5">
        {products.length ? (
          <ProductList products={products} ranked showScore={sustained} />
        ) : (
          <EmptyState title="No launches in this period">Try an earlier date, or <Link href="/discover" className="font-semibold text-brand-ink hover:underline">browse everything</Link>.</EmptyState>
        )}
      </div>
    </div>
  );
}
