"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Star, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import type { ReviewBasis } from "@/generated/prisma/enums";
import { replyToReview, saveReview, setHelpful } from "@/lib/actions";
import { BASIS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

type Existing = { rating: number; body: string; basis: ReviewBasis | null; incentivised: boolean };

export function ReviewForm({ productId, existing }: { productId: string; existing: Existing | null }) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [body, setBody] = useState(existing?.body ?? "");
  const [basis, setBasis] = useState(existing?.basis ?? null);
  const [incentivised, setIncentivised] = useState(existing?.incentivised ?? false);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-3 rounded-xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await saveReview({ productId, rating, body, basis, incentivised });
          if (!result.ok) return void toast.error(result.error);
          toast.success(result.points ? `Review saved. You earned ${result.points} Peer Points.` : "Review saved.");
        });
      }}
    >
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">{existing ? "Your review" : "Used it? Leave a review"}</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded-md p-1 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <Star aria-hidden className={cn("size-6 transition-colors", n <= rating ? "fill-amber-500 text-amber-500" : "text-input hover:text-amber-500")} />
              <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={20} maxLength={3000} rows={3} aria-label="Your review" placeholder="What did you use it for? What worked, and what didn't?" />
      <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <legend className="mb-1.5 font-semibold">How do you use it?</legend>
        {(Object.keys(BASIS_LABELS) as ReviewBasis[]).map((value) => (
          <label key={value} className="flex items-center gap-2"><input type="radio" name="basis" required checked={basis === value} onChange={() => setBasis(value)} className="accent-primary" /> {BASIS_LABELS[value]}</label>
        ))}
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={incentivised} onChange={(e) => setIncentivised(e.target.checked)} className="mt-0.5 accent-primary" />
        <span>I was offered something for this review. <span className="text-muted-foreground">It will be shown with a label, and won&apos;t count toward the rating.</span></span>
      </label>
      <Button type="submit" disabled={pending || !rating || !basis}>{pending ? "Saving…" : existing ? "Update review" : "Post review"}</Button>
    </form>
  );
}

export function HelpfulButton({ reviewId, count, on, signedIn, own, signInHref }: { reviewId: string; count: number; on: boolean; signedIn: boolean; own: boolean; signInHref: string }) {
  const router = useRouter();
  const [state, setOptimistic] = useOptimistic({ on, count });
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost" size="sm" aria-pressed={state.on} disabled={pending || own}
      className={cn("-ml-2 text-muted-foreground tabular-nums", state.on && "text-brand-ink")}
      onClick={() => {
        if (!signedIn) return router.push(signInHref);
        startTransition(async () => {
          setOptimistic({ on: !state.on, count: state.count + (state.on ? -1 : 1) });
          const result = await setHelpful(reviewId, !state.on);
          if (!result.ok) toast.error(result.error);
        });
      }}
    >
      <ThumbsUp aria-hidden /> Helpful{state.count > 0 && ` (${state.count})`}
    </Button>
  );
}

export function ReplyForm({ reviewId, existing }: { reviewId: string; existing: string | null }) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState(existing ?? "");
  const [pending, startTransition] = useTransition();
  if (!open) return <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>{existing ? "Edit your reply" : "Reply"}</Button>;
  return (
    <form
      className="mt-2 w-full space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await replyToReview(reviewId, reply);
          if (!result.ok) return void toast.error(result.error);
          setOpen(false);
        });
      }}
    >
      <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} maxLength={1000} required aria-label="Your reply" />
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Posting…" : "Post reply"}</Button>
    </form>
  );
}
