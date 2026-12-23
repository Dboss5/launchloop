"use client";

import { useEffect } from "react";

/** Counts a view once the page is really on screen, so prefetching and most bots don't count. */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const send = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", send);
      navigator.sendBeacon(`/api/products/${slug}/view`);
    };
    document.addEventListener("visibilitychange", send);
    send();
    return () => document.removeEventListener("visibilitychange", send);
  }, [slug]);
  return null;
}
