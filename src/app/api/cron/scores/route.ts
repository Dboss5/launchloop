import { runChecks } from "@/lib/checks";
import { isDemo } from "@/lib/config";
import { db } from "@/lib/db";
import { recountReviews, refreshVisibility } from "@/lib/ranking";

export const maxDuration = 300;

/** Daily job (see vercel.json): visits every listed site, retires old reviews and lets scores fade. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }
  const prisma = await db();
  await recountReviews(prisma);
  const products = await refreshVisibility(prisma);
  const { count: expiredLimits } = await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  // Demo products point at example.com, so visiting them would prove nothing.
  const sites = isDemo ? null : await runChecks(prisma);
  return Response.json({ products, expiredLimits, sites });
}
