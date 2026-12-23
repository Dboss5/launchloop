"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { videoEmbed } from "@/lib/video";
import { Button } from "./ui/button";

type Item = { id: string; type: "IMAGE" | "VIDEO"; url: string; alt: string };

export function MediaCarousel({ items, name }: { items: Item[]; name: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  if (!items.length) return null;

  function go(to: number) {
    const el = track.current;
    el?.scrollTo({ left: el.clientWidth * to, behavior: "smooth" });
  }

  return (
    <section aria-label={`${name} images and video`} aria-roledescription="carousel">
      <ul
        ref={track}
        tabIndex={0}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-xl border bg-card [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {items.map((item) => (
          <li key={item.id} className="aspect-video w-full shrink-0 snap-center">
            <Slide item={item} />
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Previous" disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft /></Button>
          <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">{index + 1} of {items.length}</span>
          <Button variant="ghost" size="icon" aria-label="Next" disabled={index === items.length - 1} onClick={() => go(index + 1)}><ChevronRight /></Button>
        </div>
      )}
    </section>
  );
}

function Slide({ item }: { item: Item }) {
  if (item.type === "IMAGE") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.url} alt={item.alt} referrerPolicy="no-referrer" className="size-full object-contain" />;
  }
  const embed = videoEmbed(item.url);
  return embed ? (
    <iframe src={embed} title={item.alt} loading="lazy" allowFullScreen allow="fullscreen; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" className="size-full" />
  ) : (
    <video src={item.url} controls preload="metadata" aria-label={item.alt} className="size-full" />
  );
}
