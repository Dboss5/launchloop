import { db } from "@/lib/db";
import { refreshVisibility } from "@/lib/ranking";

/** Daily job (see vercel.json). Scores fade with time, so quiet products need a refresh too. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }
  const prisma = await db();
  const products = await refreshVisibility(prisma);
  const { count: expiredLimits } = await prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return Response.json({ products, expiredLimits });
}
