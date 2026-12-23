import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getViewer, signIn } from "@/lib/auth";
import { authProviders, isDemo, site } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

/** Only same-site paths, so a crafted link can't bounce people elsewhere after sign-in. */
function safePath(value: unknown) {
  return typeof value === "string" && /^\/(?![/\\])/.test(value) ? value : "/";
}

export default async function SignIn({ searchParams }: PageProps<"/signin">) {
  const { next, callbackUrl, error } = await searchParams;
  const redirectTo = safePath(next ?? callbackUrl);
  if (await getViewer()) redirect(redirectTo);

  async function start(form: FormData) {
    "use server";
    await signIn(String(form.get("provider")), { redirectTo });
  }
  const options = [
    ["github", "Continue with GitHub", authProviders.github],
    ["google", "Continue with Google", authProviders.google],
    ["demo", "Continue as the demo maker", isDemo],
  ] as const;
  const available = options.filter(([, , on]) => on);

  return (
    <div className="mx-auto max-w-sm py-12 text-center">
      <h1 className="text-2xl font-bold">Sign in to {site.name}</h1>
      <p className="mt-2 text-muted-foreground">Launch products, upvote, review and earn Peer Points.</p>
      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error === "OAuthAccountNotLinked" ? "That email already has an account. Sign in the way you did the first time." : "Sign-in didn't finish. Try again."}
        </p>
      )}
      <form action={start} className="mt-8 space-y-3">
        {available.map(([id, label]) => (
          <Button key={id} type="submit" name="provider" value={id} variant="outline" size="lg" className="w-full bg-card">{label}</Button>
        ))}
      </form>
      {!available.length && <p className="mt-8 text-sm text-muted-foreground">Sign-in isn&apos;t set up yet. Add GitHub or Google credentials to the environment.</p>}
    </div>
  );
}
