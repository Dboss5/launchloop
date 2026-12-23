"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Triangle } from "lucide-react";
import { toast } from "sonner";
import { setVote } from "@/lib/actions";
import { cn } from "@/lib/utils";

type Props = { productId: string; name: string; count: number; voted: boolean; signedIn: boolean; isOwner?: boolean; wide?: boolean };

export function UpvoteButton({ productId, name, count, voted, signedIn, isOwner, wide }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [vote, setOptimistic] = useOptimistic({ count, voted });

  function toggle() {
    if (!signedIn) return router.push(`/signin?next=${encodeURIComponent(pathname)}`);
    if (isOwner) return void toast("You can't upvote your own product.");
    const on = !vote.voted;
    startTransition(async () => {
      setOptimistic({ voted: on, count: vote.count + (on ? 1 : -1) });
      const result = await setVote(productId, on);
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={vote.voted}
      aria-label={`Upvote ${name}, ${vote.count} ${vote.count === 1 ? "upvote" : "upvotes"}`}
      className={cn(
        "group relative z-10 flex shrink-0 items-center justify-center rounded-xl border font-semibold tabular-nums transition-[color,background-color,border-color,transform] duration-150 active:scale-95",
        "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        wide ? "h-11 gap-2 px-5 text-sm" : "h-16 w-14 flex-col gap-1 text-sm",
        vote.voted
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-card text-foreground hover:border-brand hover:text-brand-ink",
      )}
    >
      <Triangle aria-hidden className={cn("size-4 transition-transform duration-150 group-hover:-translate-y-0.5", vote.voted && "fill-current")} />
      {wide && <span>{vote.voted ? "Upvoted" : "Upvote"}</span>}
      <span>{vote.count.toLocaleString("en-US")}</span>
    </button>
  );
}
