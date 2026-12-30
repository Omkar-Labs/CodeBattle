import { prisma } from "@/lib/prisma";

const DAILY_STREAK_BONUS = 15;

/**
 * Recomputes a user's DSA points, Core theory points, streak count, and
 * streak bonus points inside a clean database update.
 */
export async function syncUserPointsAndStreak(
  userId: string,
  activeDay: number
) {
  const [user, dsaAgg, coreAgg] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        currentStreak: true,
        longestStreak: true,
        lastActiveDay: true,
        streakBonusPoints: true,
      },
    }),
    prisma.dsaSubmission.aggregate({
      where: { userId, status: "ACCEPTED" },
      _sum: { pointsAwarded: true },
    }),
    prisma.coreSubmission.aggregate({
      where: { userId },
      _sum: { score: true },
    }),
  ]);

  if (!user) return null;

  const dsaPoints = dsaAgg._sum.pointsAwarded ?? 0;
  const corePoints = coreAgg._sum.score ?? 0;

  let currentStreak = user.currentStreak;
  let longestStreak = user.longestStreak;
  let lastActiveDay = user.lastActiveDay;
  let streakBonusPoints = user.streakBonusPoints;

  if (lastActiveDay !== activeDay) {
    if (lastActiveDay === activeDay - 1) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
    }
    longestStreak = Math.max(longestStreak, currentStreak);
    lastActiveDay = activeDay;
    streakBonusPoints += DAILY_STREAK_BONUS;
  }

  const totalPoints = dsaPoints + corePoints + streakBonusPoints;

  return prisma.user.update({
    where: { id: userId },
    data: {
      dsaPoints,
      corePoints,
      streakBonusPoints,
      totalPoints,
      currentStreak,
      longestStreak,
      lastActiveDay,
    },
    select: {
      totalPoints: true,
      dsaPoints: true,
      corePoints: true,
      streakBonusPoints: true,
      currentStreak: true,
      longestStreak: true,
      lastActiveDay: true,
    },
  });
}
