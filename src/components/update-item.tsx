import Link from "next/link";
import { Flag, GitCommitHorizontal } from "lucide-react";
import type { UpdateKind } from "@/generated/prisma/enums";
import { timeAgo } from "@/lib/format";

type Props = { kind: UpdateKind; title: string; body: string; createdAt: Date; product?: { slug: string; name: string }; clamp?: boolean };

export function UpdateItem({ kind, title, body, createdAt, product, clamp }: Props) {
  const milestone = kind === "MILESTONE";
  const Icon = milestone ? Flag : GitCommitHorizontal;
  return (
    <article className="flex gap-3">
      <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ${milestone ? "bg-verified/12 text-verified-ink" : "bg-tech/10 text-tech-ink dark:bg-tech/20"}`}>
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">
          {product && (
            <>
              <Link href={`/products/${product.slug}`} className="font-semibold text-foreground hover:underline">{product.name}</Link>{" "}
            </>
          )}
          {milestone ? "Milestone" : "Changelog"}, <time dateTime={createdAt.toISOString()}>{timeAgo(createdAt)}</time>
        </p>
        <h3 className="mt-0.5 text-sm font-semibold">{title}</h3>
        <p className={`mt-0.5 text-sm text-pretty whitespace-pre-line text-muted-foreground ${clamp ? "line-clamp-2" : ""}`}>{body}</p>
      </div>
    </article>
  );
}
