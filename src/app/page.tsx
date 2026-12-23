import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { LinkTabs } from "@/components/link-tabs";
import { LiveRefresh } from "@/components/live-refresh";
import { ProductList } from "@/components/product-list";
import { buttonVariants } from "@/components/ui/button";
import { UpdateItem } from "@/components/update-item";
import { UserAvatar } from "@/components/user-avatar";
import { parsePeriod, periodRange } from "@/lib/periods";
import { launchBoard, leastSeen, recentUpdates, searchProducts, topMakers } from "@/lib/queries";

export const dynamic = "force-dynamic";

const HEADINGS = { daily: "Launching today", weekly: "Launched this week", monthly: "Launched this month" };

function timeLeft(end: Date) {
  const minutes = Math.max(1, Math.round((end.getTime() - Date.now()) / 60_000));
  const days = Math.floor(minutes / 1440);
  if (days) return `${days}d ${Math.floor((minutes % 1440) / 60)}h`;
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const period = parsePeriod((await searchParams).period);
  const now = new Date();
  const [board, lasting, unseen, updates, makers] = await Promise.all([
    launchBoard(period, now),
    searchProducts({ sort: "visibility", take: 5 }),
    leastSeen(3),
    recentUpdates(5),
    topMakers(5),
  ]);

  return (
    <div className="space-y-10">
    <section aria-labelledby="intro" className="rounded-2xl border bg-card p-5 sm:p-7">
      <h1 id="intro" className="text-2xl font-bold sm:text-3xl">Software you can check</h1>
      <p className="mt-1.5 max-w-prose text-pretty text-muted-foreground">
        Websites and prices are visited daily, dead products are marked, and nobody can pay for a better spot. <Link href="/how-it-works" className="font-medium text-foreground underline underline-offset-2">See the rules</Link>
      </p>
      <form action="/find" className="mt-4 flex gap-2 max-sm:flex-col">
        <input name="need" required maxLength={200} aria-label="What do you need software for?" placeholder="What do you need? Try “chase late invoices”" className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:flex-none" />
        <button type="submit" className={buttonVariants({ size: "lg", className: "h-11" })}>Find matches</button>
      </form>
    </section>
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <LiveRefresh />
      <div className="min-w-0 space-y-12">
        <section aria-labelledby="board">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="board" className="text-xl font-bold sm:text-2xl">{HEADINGS[period]}</h2>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">Upvotes count for another {timeLeft(periodRange(period, now).end)}.</p>
            </div>
            <LinkTabs
              label="Launch period"
              items={[
                { href: "/", label: "Today", active: period === "daily" },
                { href: "/?period=weekly", label: "This week", active: period === "weekly" },
                { href: "/?period=monthly", label: "This month", active: period === "monthly" },
              ]}
            />
          </div>
          {board.length ? (
            <ProductList products={board.slice(0, 20)} ranked />
          ) : (
            <EmptyState title="The board is open">
              Nothing has launched yet. Submit now and you get the top spot to yourself for a while.
              <p className="mt-4"><Link href="/submit" className={buttonVariants()}>Submit product</Link></p>
            </EmptyState>
          )}
        </section>

        {unseen.length > 0 && (
          <section aria-labelledby="unseen">
            <h2 id="unseen" className="text-xl font-bold">Waiting to be seen</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">Recent launches with the fewest views. Every new product gets a turn here.</p>
            <ProductList products={unseen} />
          </section>
        )}

        {lasting.items.length > 0 && (
          <section aria-labelledby="lasting">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 id="lasting" className="text-xl font-bold">Still going strong</h2>
                <p className="mt-1 text-sm text-muted-foreground">Ranked by ongoing activity, whenever they launched.</p>
              </div>
              <Link href="/leaderboard?board=visibility" className="text-sm font-semibold whitespace-nowrap text-tech-ink hover:underline">See all</Link>
            </div>
            <ProductList products={lasting.items} showScore />
          </section>
        )}
      </div>

      <aside className="space-y-8">
        <section aria-labelledby="public" className="rounded-xl border bg-card p-5">
          <h2 id="public" className="font-semibold"><Link href="/updates" className="hover:underline">Building in public</Link></h2>
          <div className="mt-4 space-y-5">
            {updates.map((u) => <UpdateItem key={u.id} {...u} clamp />)}
            {!updates.length && <p className="text-sm text-muted-foreground">Changelogs and milestones from makers appear here.</p>}
          </div>
        </section>
        {makers.length > 0 && (
          <section aria-labelledby="peers" className="rounded-xl border bg-card p-5">
            <h2 id="peers" className="font-semibold"><Link href="/makers" className="hover:underline">Most Peer Points</Link></h2>
            <ol className="mt-3 space-y-1">
              {makers.map((m) => (
                <li key={m.id}>
                  <Link href={`/makers/${m.handle}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                    <UserAvatar name={m.name} image={m.image} />
                    <span className="min-w-0 flex-1 truncate font-medium">{m.name ?? m.handle}</span>
                    <span className="text-muted-foreground tabular-nums">{m.peerPoints}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}
      </aside>
    </div>
    </div>
  );
}
