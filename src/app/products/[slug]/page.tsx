import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, FileJson } from "lucide-react";
import { Discussion, type CommentNode } from "@/components/comments";
import { AdminTools, MakerTools } from "@/components/maker-tools";
import { MediaCarousel } from "@/components/media-carousel";
import { MrrBadge, Pill, ScorePill, Stars } from "@/components/pills";
import { ProductLogo } from "@/components/product-logo";
import { HelpfulButton, ReviewForm } from "@/components/reviews";
import { buttonVariants } from "@/components/ui/button";
import { UpdateItem } from "@/components/update-item";
import { UpvoteButton } from "@/components/upvote-button";
import { UserAvatar } from "@/components/user-avatar";
import { VisitLink } from "@/components/visit-link";
import { getViewer, type Viewer } from "@/lib/auth";
import { db } from "@/lib/db";
import { averageRating, plural, priceLabel, timeAgo } from "@/lib/format";
import { productJsonLd } from "@/lib/public-api";
import { canView, comparableProducts, getProduct, isLive, votedIds, type ProductCardData, type ProductDetail } from "@/lib/queries";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const [product, viewer] = await Promise.all([getProduct(slug), getViewer()]);
  if (!product || !canView(product, viewer)) notFound();
  return { product, viewer };
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { product: p } = await load((await params).slug);
  const path = `/products/${p.slug}`;
  return {
    title: `${p.name}: ${p.tagline}`,
    description: p.description.slice(0, 160),
    alternates: { canonical: path, types: { "application/json": `/api/v1${path}` } },
    openGraph: { title: p.name, description: p.tagline, url: path },
    ...(!isLive(p) && { robots: { index: false } }),
  };
}

function buildThread(p: ProductDetail, viewer: Viewer | null): CommentNode[] {
  const nodes = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];
  for (const c of p.comments) {
    const node: CommentNode = {
      id: c.id, body: c.body, deleted: Boolean(c.deletedAt), when: timeAgo(c.createdAt), iso: c.createdAt.toISOString(),
      isMaker: c.userId === p.ownerId, canDelete: viewer?.id === c.userId || Boolean(viewer?.isAdmin),
      user: c.deletedAt ? { name: null, handle: "", image: null } : c.user, replies: [],
    };
    nodes.set(c.id, node);
    const parent = c.parentId && nodes.get(c.parentId);
    (parent ? parent.replies : roots).push(node);
  }
  const prune = (list: CommentNode[]): CommentNode[] =>
    list.map((n) => ({ ...n, replies: prune(n.replies) })).filter((n) => !n.deleted || n.replies.length);
  return prune(roots);
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { product: p, viewer } = await load((await params).slug);
  const prisma = await db();
  const [peers, voted, helpful] = await Promise.all([
    comparableProducts(p),
    votedIds(viewer?.id, [p.id]),
    viewer ? prisma.reviewHelpful.findMany({ where: { userId: viewer.id, review: { productId: p.id } }, select: { reviewId: true } }) : [],
  ]);
  const isOwner = viewer?.id === p.ownerId;
  const live = isLive(p);
  const rating = averageRating(p);
  const signInHref = `/signin?next=${encodeURIComponent(`/products/${p.slug}`)}`;
  const marked = new Set(helpful.map((h) => h.reviewId));
  const mine = p.reviews.find((r) => r.userId === viewer?.id);

  return (
    <div className="space-y-8">
      {live && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(p)).replace(/</g, "\\u003c") }} />}
      {!live && (
        <p className="rounded-xl border border-tech/30 bg-tech/10 px-4 py-3 text-sm">
          {p.hidden ? "This listing is hidden. Only you and admins can see it." : `Scheduled for ${p.launchAt.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}, midnight UTC. Only you can see it until then.`}
        </p>
      )}

      <header className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <ProductLogo name={p.name} src={p.logoUrl} className="size-16 rounded-2xl sm:size-20" />
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-2xl font-bold sm:text-3xl">{p.name}</h1>
          <p className="mt-1 text-pretty text-muted-foreground">{p.tagline}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {rating !== null && <span className="mr-1 flex items-center gap-1.5 text-sm"><Stars value={rating} /><span className="text-muted-foreground tabular-nums">{rating.toFixed(1)} from {plural(p.reviewCount, "review")}</span></span>}
            <MrrBadge cents={p.mrrCents} currency={p.mrrCurrency} />
          </div>
        </div>
        <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
          <VisitLink href={p.url} slug={p.slug} />
          {live && <UpvoteButton wide productId={p.id} name={p.name} count={p.voteCount} voted={voted.has(p.id)} signedIn={Boolean(viewer)} isOwner={isOwner} />}
        </div>
      </header>

      {isOwner && <MakerTools productId={p.id} slug={p.slug} verified={Boolean(p.mrrVerifiedAt)} />}
      {viewer?.isAdmin && <AdminTools productId={p.id} hidden={p.hidden} />}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-12">
          <MediaCarousel items={p.media} name={p.name} />

          <section aria-labelledby="about">
            <h2 id="about" className="text-xl font-bold">About {p.name}</h2>
            <p className="mt-3 max-w-prose text-pretty whitespace-pre-line">{p.description}</p>
            {(p.useCases.length > 0 || p.audiences.length > 0) && (
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <FactList title="Use it for" items={p.useCases} />
                <FactList title="Made for" items={p.audiences} />
              </div>
            )}
          </section>

          {peers.length > 0 && <Comparison product={p} peers={peers} />}

          {p.updates.length > 0 && (
            <section aria-labelledby="updates">
              <h2 id="updates" className="text-xl font-bold">Changelog and milestones</h2>
              <div className="mt-4 space-y-6">{p.updates.map((u) => <UpdateItem key={u.id} {...u} />)}</div>
            </section>
          )}

          <section aria-labelledby="reviews">
            <h2 id="reviews" className="text-xl font-bold">Reviews</h2>
            <div className="mt-4 space-y-6">
              {!viewer && live && <Link href={signInHref} className={buttonVariants({ variant: "outline" })}>Sign in to review</Link>}
              {viewer && !isOwner && live && <ReviewForm key={mine?.updatedAt.toISOString()} productId={p.id} existing={mine ? { rating: mine.rating, body: mine.body } : null} />}
              {p.reviews.map((r) => (
                <article key={r.id} className="flex gap-3">
                  <UserAvatar name={r.user.name} image={r.user.image} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-sm">
                      <Link href={`/makers/${r.user.handle}`} className="font-semibold hover:underline">{r.user.name ?? r.user.handle}</Link>
                      <Stars value={r.rating} />
                      <time dateTime={r.createdAt.toISOString()} className="text-muted-foreground">{timeAgo(r.createdAt)}</time>
                    </div>
                    <p className="mt-1 max-w-prose text-sm break-words whitespace-pre-line">{r.body}</p>
                    <HelpfulButton reviewId={r.id} count={r._count.helpful} on={marked.has(r.id)} signedIn={Boolean(viewer)} own={r.userId === viewer?.id} signInHref={signInHref} />
                  </div>
                </article>
              ))}
              {!p.reviews.length && <p className="text-sm text-muted-foreground">No reviews yet.</p>}
            </div>
          </section>

          <section aria-labelledby="discussion">
            <h2 id="discussion" className="mb-4 text-xl font-bold">Discussion</h2>
            {live ? <Discussion thread={buildThread(p, viewer)} productId={p.id} signedIn={Boolean(viewer)} signInHref={signInHref} /> : <p className="text-sm text-muted-foreground">Opens on launch day.</p>}
          </section>
        </div>

        <aside className="space-y-6">
          <section aria-label="Maker" className="rounded-xl border bg-card p-5">
            <Link href={`/makers/${p.owner.handle}`} className="group flex items-center gap-3">
              <UserAvatar name={p.owner.name} image={p.owner.image} className="size-11" />
              <span className="min-w-0">
                <span className="block truncate font-semibold group-hover:underline">{p.owner.name ?? p.owner.handle}</span>
                <span className="block text-sm text-muted-foreground tabular-nums">Maker, {p.owner.peerPoints} Peer Points</span>
              </span>
            </Link>
            {p.owner.headline && <p className="mt-3 text-sm text-muted-foreground">{p.owner.headline}</p>}
          </section>

          <dl className="space-y-4 rounded-xl border bg-card p-5 text-sm">
            <Fact term="Visibility"><ScorePill score={p.visibilityScore} /></Fact>
            <Fact term="Pricing">{priceLabel(p)}</Fact>
            <Fact term="Platforms">{p.platforms.join(", ")}</Fact>
            <Fact term="Launched"><time dateTime={p.launchAt.toISOString()}>{p.launchAt.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })}</time></Fact>
            <Fact term="Categories">
              <span className="flex flex-wrap gap-1.5">
                {p.categories.map((c) => <Link key={c.slug} href={`/categories/${c.slug}`}><Pill className="hover:text-foreground">{c.name}</Pill></Link>)}
              </span>
            </Fact>
          </dl>

          {live && (
            <a href={`/api/v1/products/${p.slug}`} className="flex items-center gap-2 text-sm font-medium text-tech-ink hover:underline">
              <FileJson aria-hidden className="size-4" /> This listing as JSON, for AI assistants
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

function FactList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 space-y-1.5 text-sm">
        {items.map((item) => <li key={item} className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-verified" />{item}</li>)}
      </ul>
    </div>
  );
}

function Comparison({ product, peers }: { product: ProductCardData; peers: ProductCardData[] }) {
  const all = [product, ...peers];
  const rows: [string, (p: ProductCardData) => React.ReactNode][] = [
    ["Pricing", (p) => priceLabel(p)],
    ["Rating", (p) => (p.reviewCount ? `${averageRating(p)!.toFixed(1)} (${p.reviewCount})` : "No reviews")],
    ["Visibility", (p) => Math.round(p.visibilityScore)],
    ["Upvotes", (p) => p.voteCount.toLocaleString("en-US")],
    ["Platforms", (p) => p.platforms.join(", ")],
  ];
  return (
    <section aria-labelledby="compare">
      <h2 id="compare" className="text-xl font-bold">{product.name} and its alternatives</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border bg-card" tabIndex={0} role="region" aria-labelledby="compare">
        <table className="w-full min-w-140 text-left text-sm">
          <thead>
            <tr className="border-b">
              <td className="w-24 p-3" />
              {all.map((p, i) => (
                <th key={p.id} scope="col" className="p-3 align-top font-semibold">
                  <span className="flex items-center gap-2">
                    <ProductLogo name={p.name} src={p.logoUrl} className="size-7 rounded-md text-sm" />
                    {i ? <Link href={`/products/${p.slug}`} className="hover:underline">{p.name}</Link> : p.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label} className="border-b last:border-0">
                <th scope="row" className="p-3 align-top font-medium text-muted-foreground">{label}</th>
                {all.map((p) => <td key={p.id} className="p-3 align-top tabular-nums">{value(p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
