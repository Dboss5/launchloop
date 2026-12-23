"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveProfile } from "@/lib/actions";
import type { FieldErrors } from "@/lib/validation";
import { Field } from "./field";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

type Values = { name: string; headline: string; bio: string; website: string };

export function ProfileForm({ initial }: { initial: Values }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, startTransition] = useTransition();
  const props = (name: keyof Values) => ({ id: name, name, defaultValue: initial[name], "aria-describedby": `${name}-note`, "aria-invalid": Boolean(errors[name]) });
  return (
    <form
      noValidate
      className="space-y-5 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        startTransition(async () => {
          const result = await saveProfile(data);
          if (result.ok) {
            toast.success("Profile saved.");
            return router.push(`/makers/${result.handle}`);
          }
          setErrors(result.fields ?? {});
          toast.error(result.error);
        });
      }}
    >
      <Field id="name" label="Name" error={errors.name}><Input {...props("name")} maxLength={60} /></Field>
      <Field id="headline" label="Headline" error={errors.headline} hint="One line about what you're building."><Input {...props("headline")} maxLength={100} /></Field>
      <Field id="website" label="Website" error={errors.website}><Input type="url" placeholder="https://" {...props("website")} /></Field>
      <Field id="bio" label="About you" error={errors.bio}><Textarea {...props("bio")} rows={5} maxLength={1000} /></Field>
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</Button>
    </form>
  );
}
