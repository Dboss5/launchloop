import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { getViewer, signOut } from "@/lib/auth";
import { site } from "@/lib/config";
import { followFeed } from "@/lib/queries";
import { ThemeToggle } from "./theme";
import { buttonVariants } from "./ui/button";
import { UserMenu } from "./user-menu";

const NAV = [
  ["/find", "Find a match"],
  ["/leaderboard", "Leaderboard"],
  ["/discover", "Discover"],
  ["/upcoming", "Upcoming"],
  ["/updates", "Build in public"],
] as const;

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2 font-bold tracking-tight">
      <svg viewBox="0 0 32 32" aria-hidden className="size-8">
        <rect width="32" height="32" rx="9" className="fill-brand" />
        <path d="M22.5 16a6.5 6.5 0 1 1-3.2-5.6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="m16.8 11.2 5.6-.2-2.6-5z" fill="#fff" />
      </svg>
      <span className="max-sm:sr-only">{site.name}</span>
    </Link>
  );
}

export async function SiteHeader() {
  const viewer = await getViewer();
  const unread = viewer ? (await followFeed(viewer.id)).filter((e) => e.at > viewer.followingSeenAt).length : 0;
  async function leave() {
    "use server";
    await signOut({ redirectTo: "/" });
  }
  const links = NAV.map(([href, label]) => (
    <Link key={href} href={href} className="rounded-md px-2.5 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground">
      {label}
    </Link>
  ));

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Logo />
        <form action="/discover" role="search" className="relative min-w-0 flex-1 sm:max-w-60">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            aria-label="Search products"
            placeholder="Search products"
            className="h-9 w-full rounded-lg border border-transparent bg-muted pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
          />
        </form>
        <nav aria-label="Main" className="ml-1 hidden xl:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Link href="/submit" className={buttonVariants({ className: "max-sm:px-2.5" })}>
            <Plus aria-hidden className="sm:hidden" />
            <span className="max-sm:sr-only">Submit product</span>
          </Link>
          {viewer ? (
            <UserMenu name={viewer.name} handle={viewer.handle} image={viewer.image} points={viewer.peerPoints} unread={unread} isAdmin={viewer.isAdmin} signOut={leave} />
          ) : (
            <Link href="/signin" className={buttonVariants({ variant: "outline" })}>Sign in</Link>
          )}
        </div>
      </div>
      <nav aria-label="Main" className="flex overflow-x-auto border-t px-1.5 xl:hidden">{links}</nav>
    </header>
  );
}
