import Link from "next/link";
import { cn } from "@/lib/utils";

export function LinkTabs({ label, items }: { label: string; items: { href: string; label: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="inline-flex rounded-lg border bg-card p-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
            item.active && "bg-secondary text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
