// What each step in a job search is worth (src/lib/points/points.ts). A step counts once:
// one swipe per job, one interview per application.
export const POINTS = { swipe: 1, like: 2, tailor: 10, applied: 20, interview: 50 } as const;
export type PointKind = keyof typeof POINTS;

export type PointsSummary = {
  // Days in a row with points, ending today, or yesterday while today has none yet.
  streak: number;
  today: number;
  week: number;
  bestWeek: number;
  // The share of people with points this week who have fewer (0-100), or null while too few to say.
  beat: number | null;
};

export type PointsResponse = { points: PointsSummary };

// The page's own count after a step, until the next read from the server.
export function earn(points: PointsSummary, kind: PointKind): PointsSummary {
  const week = points.week + POINTS[kind];
  return {
    ...points,
    streak: points.today > 0 ? points.streak : points.streak + 1,
    today: points.today + POINTS[kind],
    week,
    bestWeek: Math.max(points.bestWeek, week),
  };
}
