/**
 * Two rankings, on purpose:
 *  - launchScore ranks a launch board (day, week or month).
 *  - visibilityScore ranks a product for as long as people keep using and discussing it.
 */

export const VELOCITY_WINDOW_HOURS = 3;
export const VELOCITY_WEIGHT = 0.5;

/** Upvotes plus a bonus for upvotes that arrived in the last few hours of the window. */
export function launchScore(votes: number, recentVotes: number) {
  return votes + recentVotes * VELOCITY_WEIGHT;
}

export const HALF_LIFE_DAYS = 30;
/** Older reviews stay readable but stop counting. Software changes too much in a year. */
export const REVIEW_WINDOW_DAYS = 365;
export function reviewCounts(r: { incentivised: boolean; updatedAt: Date }, now = Date.now()) {
  return !r.incentivised && now - r.updatedAt.getTime() < REVIEW_WINDOW_DAYS * 86_400_000;
}
export const WEIGHTS = {
  vote: 1,
  /** Per person per day, so one long argument can't dominate. Owner comments don't count. */
  comment: 3,
  /** Multiplied by the star rating. Reviews written for a reward count for nothing. */
  reviewStar: 1.5,
  /** At most one per product per day. */
  update: 8,
  /** Unique visitor per day. */
  click: 0.4,
} as const;
/** Raw activity worth about 63 points out of 100. */
export const SCORE_SCALE = 250;

export type Activity = { kind: keyof typeof WEIGHTS; ageDays: number; multiplier?: number };

export function decay(ageDays: number) {
  return Math.pow(0.5, Math.max(0, ageDays) / HALF_LIFE_DAYS);
}

/** Reference implementation of the SQL in ranking.ts. The tests hold the two together. */
export function visibilityScore(activity: Activity[]) {
  const raw = activity.reduce(
    (sum, a) => sum + WEIGHTS[a.kind] * (a.multiplier ?? 1) * decay(a.ageDays),
    0,
  );
  return 100 * (1 - Math.exp(-raw / SCORE_SCALE));
}
