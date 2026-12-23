"use client";

import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { UserAvatar } from "./user-avatar";

type Props = { name: string | null; handle: string; image: string | null; points: number; unread: number; isAdmin: boolean; signOut: () => Promise<void> };

export function UserMenu({ name, handle, image, points, unread, isAdmin, signOut }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={unread ? `Your account, ${unread} new in Following` : "Your account"} className="relative rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        <UserAvatar name={name} image={image} className="size-9" />
        {unread > 0 && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-brand" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-semibold">{name ?? handle}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{points.toLocaleString("en-US")} Peer Points</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={`/makers/${handle}`} />}>Your profile</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/following" />}>Following{unread > 0 && <span className="ml-auto text-xs font-semibold text-brand-ink tabular-nums">{unread} new</span>}</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>Edit profile</DropdownMenuItem>
        {isAdmin && <DropdownMenuItem render={<Link href="/moderation" />}>Hidden listings</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
