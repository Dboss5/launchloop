"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { answerCorrection, suggestCorrection } from "@/lib/actions";
import { CORRECTABLE } from "@/lib/buying-facts";
import type { FieldErrors } from "@/lib/validation";
import { Field } from "./field";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export type Report = {
  id: string; field: string; suggestion: string; sourceUrl: string | null; status: "OPEN" | "ACCEPTED" | "DECLINED";
  response: string | null; by: string; when: string;
};
type Props = { productId: string; reports: Report[]; signedIn: boolean; isOwner: boolean; signInHref: string };

const STATUS = { OPEN: "Waiting for the maker", ACCEPTED: "Confirmed", DECLINED: "Not changed" };

export function Corrections({ productId, reports, signedIn, isOwner, signInHref }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="corrections">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="corrections" className="text-xl font-bold">Corrections</h2>
        {!isOwner && (
          <Button variant="outline" aria-expanded={open} onClick={() => (signedIn ? setOpen(!open) : router.push(signInHref))}>Report something wrong</Button>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Every report stays public, with the maker&apos;s answer.</p>
      {open && <ReportForm productId={productId} onDone={() => setOpen(false)} />}
      {reports.length > 0 && (
        <ul className="mt-4 divide-y rounded-xl border bg-card">
          {reports.map((r) => (
            <li key={r.id} className="p-4 text-sm">
              <p className="flex flex-wrap items-center justify-between gap-x-3">
                <span className="font-semibold">{r.field}</span>
                <span className={r.status === "ACCEPTED" ? "font-medium text-verified-ink" : r.status === "OPEN" ? "font-medium text-brand-ink" : "font-medium text-muted-foreground"}>{STATUS[r.status]}</span>
              </p>
              <p className="mt-1 break-words whitespace-pre-line">{r.suggestion}</p>
              {r.sourceUrl && <a href={r.sourceUrl} target="_blank" rel="noopener nofollow ugc" className="mt-1 block truncate text-tech-ink hover:underline">{r.sourceUrl}</a>}
              <p className="mt-1 text-muted-foreground">{r.by}, {r.when}</p>
              {r.response && <p className="mt-2 border-l-2 pl-3 break-words"><span className="font-semibold">Maker:</span> {r.response}</p>}
              {isOwner && r.status === "OPEN" && <AnswerForm id={r.id} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReportForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="mt-4 space-y-4 rounded-xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        startTransition(async () => {
          const result = await suggestCorrection({ ...data, productId });
          if (result.ok) {
            toast.success("Reported. The maker will see it on this page.");
            return onDone();
          }
          setErrors(result.fields ?? {});
          toast.error(result.error);
        });
      }}
    >
      <Field id="field" label="What's wrong?" error={errors.field}>
        <select id="field" name="field" aria-describedby="field-note" className="h-10 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
          {CORRECTABLE.map((f) => <option key={f}>{f}</option>)}
        </select>
      </Field>
      <Field id="suggestion" label="What should it say?" error={errors.suggestion}><Textarea id="suggestion" name="suggestion" rows={2} maxLength={500} required aria-describedby="suggestion-note" /></Field>
      <Field id="sourceUrl" label="Where did you see it?" error={errors.sourceUrl} hint="Optional. A link helps the maker confirm it."><Input id="sourceUrl" name="sourceUrl" type="url" placeholder="https://" aria-describedby="sourceUrl-note" /></Field>
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send report"}</Button>
    </form>
  );
}

function AnswerForm({ id }: { id: string }) {
  const [response, setResponse] = useState("");
  const [pending, startTransition] = useTransition();
  const answer = (accept: boolean) =>
    startTransition(async () => {
      const result = await answerCorrection({ id, accept, response });
      if (!result.ok) return void toast.error(result.error);
      toast.success(accept ? "Confirmed. Now update your listing." : "Answer posted.");
    });
  return (
    <div className="mt-3 space-y-2">
      <Textarea value={response} onChange={(e) => setResponse(e.target.value)} rows={2} maxLength={500} aria-label="Your answer" placeholder="Your answer. Needed if you're not changing anything." />
      <div className="flex gap-2">
        <Button size="sm" disabled={pending} onClick={() => answer(true)}>They&apos;re right</Button>
        <Button size="sm" variant="outline" disabled={pending} onClick={() => answer(false)}>Keep it as is</Button>
      </div>
    </div>
  );
}
