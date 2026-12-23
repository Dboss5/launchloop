"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">This page didn&apos;t load</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Try again in a moment.{error.digest && ` If it keeps happening, mention code ${error.digest}.`}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
