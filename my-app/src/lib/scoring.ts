import { prisma } from "@/lib/prisma";
import {
  DEFAULT_CHALLENGE_SLUG,
  advanceStreak,
  computeCompetitionRanks,
  computeEffectiveStreak,
  computeQuestionRankBonus,
  computeStreakBonus,
  computeTotalScore,
  getDifficultyPoints,
} from "@/lib/scoring-constants";
import {
  invalidateLeaderboardCache,
  updateQuestionRankInRedis,
  updateUserInRedisLeaderboard,
} from "@/lib/leaderboard-redis";

export type SyncOptions = {
  /** Only advance daily streak on qualifying activity (ACCEPTED DSA or graded Core answer). */
  qualifyingActivity?: boolean;
  /** When a Core Theory question is graded, re-rank all respondents on that question. */
  questionId?: string;
  /** Redis leaderboard scope (defaults to "global"; ready for multi-challenge slugs). */
  scope?: string;
};

/**
 * Re-ranks all submissions for a single Core Theory question using standard
 * competition ranking (1, 2, 2, 4) based on best `llmScore`, assigns each user a
 * fair quality-weighted percentile rank bonus (0..10 pts), and writes the
 * sorted set to Redis (`cb:q:{questionId}:ranks`).
 *
 * Returns the list of userIds whose `aiRankBonus` / `aiAvgRank` may have changed.
 */
export async function recomputeQuestionAiRankings(
  questionId: string
): Promise<string[]> {
  const subs = await prisma.coreSubmission.findMany({
    where: { questionId },
    select: {
      id: true,
      userId: true,
      llmScore: true,
      aiRank: true,
      aiRankPoints: true,
    },
  });

  if (subs.length === 0) {
    await updateQuestionRankInRedis(questionId, []);
    return [];
  }

  const ranked = computeCompetitionRanks(
    subs.map((s) => ({
      id: s.id,
      userId: s.userId,
      score: s.llmScore,
      prevRank: s.aiRank,
      prevBonus: s.aiRankPoints,
    }))
  );

  const totalRespondents = ranked.length;
  const affectedUserIds = new Set<string>();
  const updates = [];

  for (const r of ranked) {
    const aiRankPoints = computeQuestionRankBonus({
      rank: r.rank,
      totalRespondents,
      llmScore: r.score,
    });

    if (r.prevRank !== r.rank || r.prevBonus !== aiRankPoints) {
      affectedUserIds.add(r.userId);
      updates.push(
        prisma.coreSubmission.update({
          where: { id: r.id },
          data: {
            aiRank: r.rank,
            aiRankPoints,
          },
        })
      );
    }
  }

  if (updates.length > 0) {
    await prisma.$transaction(updates);
  }

  await updateQuestionRankInRedis(
    questionId,
    ranked.map((r) => ({ userId: r.userId, llmScore: r.score }))
  );

  return Array.from(affectedUserIds);
}

/**
 * Atomically recalculates a user's difficulty-based DSA score (E:10, M:50, H:100),
 * AI Core Theory quality + per-question rank bonus, active streak (`currentStreak * 5`,
 * resetting to 0 when a day is missed), and pushes the snapshot into Redis.
 */
export async function syncUserPointsAndStreak(
  userId: string,
  activeDay: number,
  options: SyncOptions = {}
) {
  const qualifyingActivity = options.qualifyingActivity ?? true;
  const scope = options.scope ?? DEFAULT_CHALLENGE_SLUG;

  // 1. If a theory question was just submitted, recompute per-question AI rankings first
  let affectedPeerIds: string[] = [];
  if (options.questionId) {
    affectedPeerIds = await recomputeQuestionAiRankings(options.questionId);
  }

  // 2. Atomically recompute this user's stats inside a transaction (prevents race conditions)
  const updatedUser = await prisma.$transaction(async (tx) => {
    const [user, acceptedDsa, coreSubs] = await Promise.all([
      tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          username: true,
          image: true,
          currentStreak: true,
          longestStreak: true,
          lastActiveDay: true,
          isSeededBot: true,
        },
      }),
      tx.dsaSubmission.findMany({
        where: { userId, status: "ACCEPTED" },
        select: {
          problem: {
            select: { difficulty: true },
          },
        },
      }),
      tx.coreSubmission.findMany({
        where: { userId },
        select: {
          score: true,
          llmScore: true,
          aiRank: true,
          aiRankPoints: true,
        },
      }),
    ]);

    if (!user) return null;

    // DSA score strictly from difficulty tier (EASY:10, MEDIUM:50, HARD:100)
    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;
    let dsaPoints = 0;

    for (const row of acceptedDsa) {
      const diff = row.problem.difficulty;
      dsaPoints += getDifficultyPoints(diff);
      if (diff === "EASY") easySolved += 1;
      else if (diff === "MEDIUM") mediumSolved += 1;
      else if (diff === "HARD") hardSolved += 1;
    }

    // Core Theory AI score + combined per-question AI rank bonus
    let corePoints = 0;
    let aiRankBonus = 0;
    let llmScoreSum = 0;
    let aiRankSum = 0;
    let aiRankedCount = 0;

    for (const sub of coreSubs) {
      corePoints += sub.score;
      aiRankBonus += sub.aiRankPoints;
      llmScoreSum += sub.llmScore;
      if (sub.aiRank !== null && sub.aiRank > 0) {
        aiRankSum += sub.aiRank;
        aiRankedCount += 1;
      }
    }

    const aiQuestionsAnswered = coreSubs.length;
    const aiAvgScore =
      aiQuestionsAnswered > 0
        ? Number((llmScoreSum / aiQuestionsAnswered).toFixed(2))
        : 0;
    const aiAvgRank =
      aiRankedCount > 0 ? Number((aiRankSum / aiRankedCount).toFixed(2)) : null;

    // Streak & Streak Bonus (resets to 0 if missed >= 1 day; bonus = streak * 5)
    let currentStreak: number;
    let lastActiveDay = user.lastActiveDay;
    let longestStreak = user.longestStreak;

    if (qualifyingActivity) {
      currentStreak = advanceStreak(
        user.currentStreak,
        user.lastActiveDay,
        activeDay
      );
      lastActiveDay = activeDay;
      longestStreak = Math.max(longestStreak, currentStreak);
    } else {
      currentStreak = computeEffectiveStreak(
        user.currentStreak,
        user.lastActiveDay,
        activeDay
      );
    }

    const streakBonusPoints = computeStreakBonus(currentStreak);
    const totalPoints = computeTotalScore({
      dsaPoints,
      corePoints,
      aiRankBonus,
      streakBonusPoints,
    });

    return tx.user.update({
      where: { id: userId },
      data: {
        dsaPoints,
        corePoints,
        aiRankBonus,
        aiAvgScore,
        aiAvgRank,
        aiQuestionsAnswered,
        easySolved,
        mediumSolved,
        hardSolved,
        streakBonusPoints,
        totalPoints,
        currentStreak,
        longestStreak,
        lastActiveDay,
      },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        totalPoints: true,
        dsaPoints: true,
        corePoints: true,
        aiRankBonus: true,
        aiAvgScore: true,
        aiAvgRank: true,
        aiQuestionsAnswered: true,
        easySolved: true,
        mediumSolved: true,
        hardSolved: true,
        streakBonusPoints: true,
        currentStreak: true,
        longestStreak: true,
        lastActiveDay: true,
        isSeededBot: true,
      },
    });
  });

  // 3. Push updated user immediately into Redis Sorted Sets ("global" + challenge scope)
  if (updatedUser) {
    await Promise.all([
      updateUserInRedisLeaderboard(updatedUser, "global"),
      scope !== "global"
        ? updateUserInRedisLeaderboard(updatedUser, scope)
        : Promise.resolve(false),
    ]);
  }

  // 4. Refresh peer users whose relative AI rank bonus shifted on this question
  const peersToRefresh = affectedPeerIds.filter((id) => id !== userId);
  if (peersToRefresh.length > 0) {
    await Promise.all(
      peersToRefresh.map((peerId) =>
        syncUserPointsAndStreak(peerId, activeDay, {
          qualifyingActivity: false,
          scope,
        })
      )
    );
  }

  return updatedUser;
}

/**
 * Full leaderboard reconciliation: re-ranks every answered theory question,
 * recalculates every non-bot user's difficulty + AI + streak totals, and
 * refreshes the Redis leaderboard cache.
 */
export async function recomputeAllUsersLeaderboard(
  activeDay: number,
  scope: string = DEFAULT_CHALLENGE_SLUG
): Promise<{ questionsRanked: number; usersUpdated: number }> {
  const questionGroups = await prisma.coreSubmission.groupBy({
    by: ["questionId"],
  });

  for (const g of questionGroups) {
    await recomputeQuestionAiRankings(g.questionId);
  }

  const users = await prisma.user.findMany({
    where: { isSeededBot: false },
    select: { id: true },
  });

  for (const u of users) {
    await syncUserPointsAndStreak(u.id, activeDay, {
      qualifyingActivity: false,
      scope,
    });
  }

  await invalidateLeaderboardCache("global");
  if (scope !== "global") {
    await invalidateLeaderboardCache(scope);
  }

  return {
    questionsRanked: questionGroups.length,
    usersUpdated: users.length,
  };
}
