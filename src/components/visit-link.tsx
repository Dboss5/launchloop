"use client";

import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "./ui/button";

/** A plain, followed link to the product. The click is counted on the side, never through a redirect. */
export function VisitLink({ href, slug }: { href: string; slug: string }) {
  const count = () => void navigator.sendBeacon(`/api/products/${slug}/click`);
  return (
    <a href={href} target="_blank" rel="noopener" onClick={count} onAuxClick={(e) => e.button === 1 && count()} className={buttonVariants({ size: "lg" })}>
      Visit website
      <ArrowUpRight aria-hidden />
    </a>
  );
}
