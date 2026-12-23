import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";
import { refreshVisibility } from "./ranking";
import { withinLimit } from "./rate-limit";

/** Counts one person per listing and day. Stores a salted daily hash, never the IP address. */
export async function recordVisit(request: Request, slug: string, kind: "view" | "click") {
  const done = new Response(null, { status: 204 });
  const agent = request.headers.get("user-agent") ?? "";
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (request.headers.get("sec-fetch-site") !== "same-origin" || /bot|crawl|spider/i.test(agent)) return done;

  const today = new Date().toISOString().slice(0, 10);
  const hash = (text: string) => createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${today}:${text}`).digest("base64url").slice(0, 22);
  // The network limit stops one machine from posing as many visitors by changing its user agent.
  if (!(await withinLimit(`${kind}:${hash(ip)}`, kind === "view" ? 200 : 60, 3600))) return done;

  const prisma = await db();
  const product = await prisma.product.findFirst({ where: { slug, hidden: false, launchAt: { lte: new Date() } }, select: { id: true } });
  if (!product) return done;
  const data = [{ productId: product.id, visitor: hash(`${ip}:${agent}`), day: new Date(today) }];
  await prisma.$transaction(async (tx) => {
    if (kind === "view") {
      const { count } = await tx.view.createMany({ data, skipDuplicates: true });
      if (count) await tx.product.update({ where: { id: product.id }, data: { viewCount: { increment: 1 } } });
      return;
    }
    const { count } = await tx.click.createMany({ data, skipDuplicates: true });
    if (!count) return;
    await tx.product.update({ where: { id: product.id }, data: { clickCount: { increment: 1 } } });
    await refreshVisibility(tx, product.id);
  });
  return done;
}
