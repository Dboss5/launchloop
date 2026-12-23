"use client";

import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { UserAvatar } from "./user-avatar";

type Props = { name: string | null; handle: string; image: string | null; points: number; signOut: () => Promise<void> };

export function UserMenu({ name, handle, image, points, signOut }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Your account" className="rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        <UserAvatar name={name} image={image} className="size-9" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-semibold">{name ?? handle}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{points.toLocaleString("en-US")} Peer Points</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={`/makers/${handle}`} />}>Your profile</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>Edit profile</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
