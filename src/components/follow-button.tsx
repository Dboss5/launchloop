"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Bell, BellRing } from "lucide-react";
import { toast } from "sonner";
import { setFollow } from "@/lib/actions";
import { Button } from "./ui/button";

type Props = { productId: string; name: string; following: boolean; signedIn: boolean; upcoming?: boolean };

export function FollowButton({ productId, name, following, signedIn, upcoming }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [on, setOn] = useOptimistic(following);
  const [pending, startTransition] = useTransition();
  const Icon = on ? BellRing : Bell;
  return (
    <Button
      variant="outline" size="lg" className="relative z-10" aria-pressed={on} disabled={pending} aria-label={`Follow ${name}`}
      onClick={() => {
        if (!signedIn) return router.push(`/signin?next=${encodeURIComponent(pathname)}`);
        startTransition(async () => {
          setOn(!on);
          const result = await setFollow(productId, !on);
          if (!result.ok) return void toast.error(result.error);
          if (!on) toast.success(upcoming ? "We'll show it in Following on launch day." : "Price changes and updates will show in Following.");
        });
      }}
    >
      <Icon aria-hidden /> {on ? "Following" : "Follow"}
    </Button>
  );
}
