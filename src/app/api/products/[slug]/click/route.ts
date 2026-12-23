import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { refreshVisibility } from "@/lib/ranking";
import { withinLimit } from "@/lib/rate-limit";

/** Counts one visit per person, product and day. Stores a salted daily hash, never the IP address. */
export async function POST(request: Request, { params }: RouteContext<"/api/products/[slug]/click">) {
  const done = new Response(null, { status: 204 });
  const agent = request.headers.get("user-agent") ?? "";
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (request.headers.get("sec-fetch-site") !== "same-origin" || /bot|crawl|spider/i.test(agent)) return done;

  const today = new Date().toISOString().slice(0, 10);
  const hash = (text: string) => createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${today}:${text}`).digest("base64url").slice(0, 22);
  // The network limit stops one machine from posing as many visitors by changing its user agent.
  if (!(await withinLimit(`click:${hash(ip)}`, 60, 3600))) return done;

  const prisma = await db();
  const product = await prisma.product.findFirst({
    where: { slug: (await params).slug, hidden: false, launchAt: { lte: new Date() } },
    select: { id: true },
  });
  if (!product) return done;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.click.createMany({
      data: [{ productId: product.id, visitor: hash(`${ip}:${agent}`), day: new Date(today) }],
      skipDuplicates: true,
    });
    if (!count) return;
    await tx.product.update({ where: { id: product.id }, data: { clickCount: { increment: 1 } } });
    await refreshVisibility(tx, product.id);
  });
  return done;
}
