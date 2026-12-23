import type { Prisma } from "@/generated/prisma/client";

export const POINT_RULES = {
  launch: { points: 10, label: "Launch a product" },
  update: { points: 5, label: "Post a changelog or milestone" },
  review: { points: 15, label: "Write a detailed review", minLength: 120 },
  comment: { points: 3, label: "Leave a useful comment", minLength: 40 },
  correction: { points: 5, label: "Report a mistake the maker confirms" },
  helpful: { points: 5, label: "Have a review marked helpful" },
} as const;

export type PointKind = keyof typeof POINT_RULES;
export const DAILY_LIMIT = 10;

/** Pays once per (user, kind, ref), up to DAILY_LIMIT of each kind a day. Returns points paid. */
export async function award(tx: Prisma.TransactionClient, userId: string, kind: PointKind, refId: string) {
  const since = new Date(Date.now() - 86_400_000);
  const today = await tx.pointEvent.count({ where: { userId, kind, createdAt: { gte: since } } });
  if (today >= DAILY_LIMIT) return 0;

  const { points } = POINT_RULES[kind];
  const { count } = await tx.pointEvent.createMany({
    data: [{ userId, kind, refId, points }],
    skipDuplicates: true,
  });
  if (!count) return 0;
  await tx.user.update({ where: { id: userId }, data: { peerPoints: { increment: points } } });
  return points;
}

/** Takes points back when the thing that earned them is removed. */
export async function revoke(tx: Prisma.TransactionClient, userId: string, kind: PointKind, refId: string) {
  const where = { userId_kind_refId: { userId, kind, refId } };
  const event = await tx.pointEvent.findUnique({ where });
  if (!event) return;
  await tx.pointEvent.delete({ where });
  await tx.user.update({ where: { id: userId }, data: { peerPoints: { decrement: event.points } } });
}
