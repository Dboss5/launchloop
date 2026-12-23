"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { postUpdate, removeMrr, setHidden, verifyMrr } from "@/lib/actions";
import type { FieldErrors } from "@/lib/validation";
import { Field } from "./field";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export function MakerTools({ productId, slug, verified }: { productId: string; slug: string; verified: boolean }) {
  const [open, setOpen] = useState<"update" | "mrr" | null>(null);
  const toggle = (panel: "update" | "mrr") => setOpen((now) => (now === panel ? null : panel));
  return (
    <section aria-label="Maker tools" className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm font-semibold">You made this</p>
        <Button variant="outline" aria-expanded={open === "update"} onClick={() => toggle("update")}>Post an update</Button>
        <Button variant="outline" aria-expanded={open === "mrr"} onClick={() => toggle("mrr")}>{verified ? "Manage MRR badge" : "Verify MRR"}</Button>
        <Link href={`/products/${slug}/edit`} className={buttonVariants({ variant: "outline" })}>Edit listing</Link>
      </div>
      {open === "update" && <UpdateForm productId={productId} onDone={() => setOpen(null)} />}
      {open === "mrr" && <MrrForm productId={productId} verified={verified} onDone={() => setOpen(null)} />}
    </section>
  );
}

function UpdateForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="mt-4 space-y-4 border-t pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        startTransition(async () => {
          const result = await postUpdate({ ...data, productId });
          if (result.ok) {
            toast.success("Update posted.");
            return onDone();
          }
          setErrors(result.fields ?? {});
          toast.error(result.error);
        });
      }}
    >
      <fieldset className="flex gap-4 text-sm font-medium">
        <legend className="sr-only">Kind of update</legend>
        <label className="flex items-center gap-2"><input type="radio" name="kind" value="CHANGELOG" defaultChecked className="accent-primary" /> Changelog</label>
        <label className="flex items-center gap-2"><input type="radio" name="kind" value="MILESTONE" className="accent-primary" /> Milestone</label>
      </fieldset>
      <Field id="update-title" label="Title" error={errors.title}><Input id="update-title" name="title" required maxLength={120} aria-describedby="update-title-note" /></Field>
      <Field id="update-body" label="What changed" error={errors.body}><Textarea id="update-body" name="body" required rows={4} maxLength={3000} aria-describedby="update-body-note" /></Field>
      <Button type="submit" disabled={pending}>{pending ? "Posting…" : "Post update"}</Button>
    </form>
  );
}

function MrrForm({ productId, verified, onDone }: { productId: string; verified: boolean; onDone: () => void }) {
  const [key, setKey] = useState("");
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, message: string) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return void toast.error(result.error);
      toast.success(message);
      onDone();
    });
  return (
    <form
      className="mt-4 space-y-4 border-t pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => verifyMrr(productId, key), "Revenue verified.");
      }}
    >
      <Field
        id="stripe-key"
        label="Stripe restricted key"
        hint="Create a restricted key with read access to Subscriptions only. We use it once to add up your active subscriptions, and never store it. Delete it in Stripe afterwards."
      >
        <Input id="stripe-key" type="password" autoComplete="off" placeholder="rk_live_…" value={key} onChange={(e) => setKey(e.target.value)} aria-describedby="stripe-key-note" />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !key.trim()}>{pending ? "Checking…" : verified ? "Check again" : "Verify MRR"}</Button>
        {verified && <Button type="button" variant="destructive" disabled={pending} onClick={() => run(() => removeMrr(productId), "Badge removed.")}>Remove badge</Button>}
      </div>
    </form>
  );
}

export function AdminTools({ productId, hidden }: { productId: string; hidden: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button variant="outline" disabled={pending}
      onClick={() => startTransition(async () => {
        const result = await setHidden(productId, !hidden);
        if (!result.ok) toast.error(result.error);
      })}>
      {hidden ? "Show listing" : "Hide listing"}
    </Button>
  );
}
