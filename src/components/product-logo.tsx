import { cn } from "@/lib/utils";

const TILES = ["#DA552F", "#4F46E5", "#0F766E", "#B45309", "#9D174D", "#1D4ED8", "#4D7C0F"];

export function ProductLogo({ name, src, className }: { name: string; src: string | null; className?: string }) {
  const box = cn("size-14 shrink-0 overflow-hidden rounded-xl", className);
  if (src) {
    // Logos come from any host, so they skip the image optimizer rather than opening it to the web.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className={cn(box, "bg-muted object-cover")} />;
  }
  const hash = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return (
    <span aria-hidden className={cn(box, "grid place-items-center text-xl font-bold text-white")} style={{ background: TILES[hash % TILES.length] }}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
