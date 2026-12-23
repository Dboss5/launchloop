"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { appealHidden, checkNow, confirmDetails, postUpdate, removeMrr, setDiscontinued, setHidden, verifyMrr } from "@/lib/actions";
import type { FieldErrors } from "@/lib/validation";
import { Field } from "./field";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

type Panel = "update" | "mrr" | "trust";
type MakerProps = { productId: string; slug: string; verified: boolean; live: boolean; ownerTag: string; ownerProven: boolean; discontinued: boolean };

export function MakerTools({ productId, slug, verified, live, ownerTag, ownerProven, discontinued }: MakerProps) {
  const [open, setOpen] = useState<Panel | null>(null);
  const toggle = (panel: Panel) => setOpen((now) => (now === panel ? null : panel));
  return (
    <section aria-label="Maker tools" className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm font-semibold">You made this</p>
        <Button variant="outline" aria-expanded={open === "update"} onClick={() => toggle("update")}>Post an update</Button>
        <Button variant="outline" aria-expanded={open === "mrr"} onClick={() => toggle("mrr")}>{verified ? "Manage MRR badge" : "Verify MRR"}</Button>
        <Button variant="outline" aria-expanded={open === "trust"} onClick={() => toggle("trust")}>Checks and status</Button>
        {live && <Link href={`/products/${slug}/results`} className={buttonVariants({ variant: "outline" })}>Results</Link>}
        <Link href={`/products/${slug}/edit`} className={buttonVariants({ variant: "outline" })}>Edit listing</Link>
      </div>
      {open === "update" && <UpdateForm productId={productId} onDone={() => setOpen(null)} />}
      {open === "mrr" && <MrrForm productId={productId} verified={verified} onDone={() => setOpen(null)} />}
      {open === "trust" && <TrustPanel productId={productId} ownerTag={ownerTag} ownerProven={ownerProven} discontinued={discontinued} />}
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

function TrustPanel({ productId, ownerTag, ownerProven, discontinued }: Pick<MakerProps, "productId" | "ownerTag" | "ownerProven" | "discontinued">) {
  const [pending, startTransition] = useTransition();
  const [closing, setClosing] = useState(false);
  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, message: string) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return void toast.error(result.error);
      toast.success(message);
      setClosing(false);
    });
  return (
    <div className="mt-4 space-y-5 border-t pt-4 text-sm">
      <div>
        <h3 className="font-semibold">{ownerProven ? "You've proven you own the site" : "Prove you own the site"}</h3>
        {!ownerProven && (
          <>
            <p className="mt-1 text-muted-foreground">Add this tag to your home page&apos;s head, then check your site.</p>
            <pre className="mt-2 overflow-x-auto rounded-lg border bg-muted p-3 text-xs"><code>{ownerTag}</code></pre>
          </>
        )}
        <Button
          size="sm" variant="outline" className="mt-2" disabled={pending}
          onClick={() => startTransition(async () => {
            const result = await checkNow(productId);
            if (!result.ok) return void toast.error(result.error);
            if (!result.up) return void toast.error("Your site didn't answer.");
            toast.success(result.proven ? "Your site works and carries the tag." : ownerProven ? "Your site works." : "Your site works, but we didn't find the tag.");
          })}
        >
          {pending ? "Checking…" : "Check my site now"}
        </Button>
      </div>
      <div>
        <h3 className="font-semibold">Is everything here still right?</h3>
        <p className="mt-1 text-muted-foreground">Listings nobody confirms for six months are marked as possibly out of date.</p>
        <Button size="sm" variant="outline" className="mt-2" disabled={pending} onClick={() => run(() => confirmDetails(productId), "Confirmed today.")}>Yes, it&apos;s all correct</Button>
      </div>
      <div>
        <h3 className="font-semibold">{discontinued ? "This product is marked as discontinued" : "Closing the product?"}</h3>
        <p className="mt-1 text-muted-foreground">{discontinued ? "Reopening puts it back in the rankings." : "The page stays up with a notice and points people to alternatives. You can reopen it later."}</p>
        <div className="mt-2 flex gap-2">
          {discontinued ? (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setDiscontinued(productId, false), "The listing is open again.")}>Reopen</Button>
          ) : closing ? (
            <>
              <Button size="sm" variant="destructive" disabled={pending} onClick={() => run(() => setDiscontinued(productId, true), "Marked as discontinued.")}>Yes, mark as discontinued</Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => setClosing(false)}>Cancel</Button>
            </>
          ) : (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => setClosing(true)}>Mark as discontinued</Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppealForm({ productId, sent }: { productId: string; sent: string | null }) {
  const [message, setMessage] = useState(sent ?? "");
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await appealHidden(productId, message);
          if (result.ok) toast.success("Sent. An admin will read it.");
          else toast.error(result.error);
        });
      }}
    >
      <Textarea aria-label="Your answer to the admins" placeholder="What did you fix, or what did we get wrong?" value={message} onChange={(e) => setMessage(e.target.value)} required rows={3} maxLength={1000} />
      <Button type="submit" size="sm" disabled={pending}>{pending ? "Sending…" : sent ? "Update your answer" : "Ask for another look"}</Button>
    </form>
  );
}

export function AdminTools({ productId, hidden }: { productId: string; hidden: boolean }) {
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const result = await setHidden(productId, !hidden, reason);
      if (!result.ok) toast.error(result.error);
    });
  if (hidden) return <Button variant="outline" disabled={pending} onClick={save}>Show listing</Button>;
  return (
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Input aria-label="Reason for hiding" placeholder="Reason. The maker will see it." value={reason} onChange={(e) => setReason(e.target.value)} required minLength={10} maxLength={1000} className="min-w-0 flex-1 basis-60" />
      <Button type="submit" variant="outline" disabled={pending}>Hide listing</Button>
    </form>
  );
}
