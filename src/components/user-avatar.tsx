import { cn } from "@/lib/utils";

export function UserAvatar({ name, image, className }: { name: string | null; image: string | null; className?: string }) {
  const box = cn("size-8 shrink-0 overflow-hidden rounded-full", className);
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" className={cn(box, "object-cover")} />;
  }
  const initials = (name ?? "?").split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("").toUpperCase();
  return (
    <span aria-hidden className={cn(box, "grid place-items-center bg-secondary text-xs font-semibold text-secondary-foreground")}>
      {initials}
    </span>
  );
}
