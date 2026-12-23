"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-reads the board every 30 seconds while the tab is in view. */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30_000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
