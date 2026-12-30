export type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";

/**
 * Official CodeBattle scoring constants (single source of truth).
 *
 * Total score formula:
 *   totalPoints = dsaPoints + corePoints + aiRankBonus + streakBonusPoints
 *
 * Where:
 *   - dsaPoints:         EASY = 10, MEDIUM = 50, HARD = 100 (unique accepted solves)
 *   - corePoints:        0..40 per theory question from AI evaluation (llmScore / 10 * 40)
 *   - aiRankBonus:       0..10 per theory question, quality-weighted percentile rank bonus
 *   - streakBonusPoints: effectiveCurrentStreak * 5 (resets to 0 if a day is missed)
 */
export const DIFFICULTY_POINTS: Record<DifficultyLevel, number> = {
  EASY: 10,
  MEDIUM: 50,
  HARD: 100,
};

export const STREAK_BONUS_PER_DAY = 5;
export const CORE_QUESTION_MAX_POINTS = 40;
export const AI_RANK_BONUS_MAX = 10;
export const DEFAULT_CHALLENGE_SLUG = "45-day-dsa-mastery";

export function getDifficultyPoints(difficulty: DifficultyLevel): number {
  return DIFFICULTY_POINTS[difficulty] ?? DIFFICULTY_POINTS.EASY;
}

/**
 * Computes the user's *effective* current streak as of `activeDay`.
 *
 * - If lastActiveDay === activeDay:      user already submitted today -> keep currentStreak
 * - If lastActiveDay === activeDay - 1:  user submitted yesterday     -> keep currentStreak (alive)
 * - Otherwise (missed >= 1 full day or never active): streak resets to 0!
 */
export function computeEffectiveStreak(
  storedStreak: number,
  lastActiveDay: number | null,
  activeDay: number
): number {
  if (!lastActiveDay || storedStreak <= 0) return 0;
  if (lastActiveDay === activeDay || lastActiveDay === activeDay - 1) {
    return storedStreak;
  }
  return 0;
}

/**
 * Advances a user's streak when they record a qualifying submission on `activeDay`.
 *
 * - Same day:        keep current streak unchanged (no double-counting)
 * - Previous day:    increment streak by 1
 * - Missed day(s):   previous streak was lost (0), new qualifying day starts fresh at 1
 */
export function advanceStreak(
  storedStreak: number,
  lastActiveDay: number | null,
  activeDay: number
): number {
  if (lastActiveDay === activeDay) {
    return Math.max(1, storedStreak);
  }
  if (lastActiveDay === activeDay - 1) {
    return Math.max(0, storedStreak) + 1;
  }
  return 1;
}

/**
 * Streak bonus = currentStreak * 5 (0 when streak is 0 after missing a day).
 */
export function computeStreakBonus(effectiveStreak: number): number {
  if (effectiveStreak <= 0) return 0;
  return effectiveStreak * STREAK_BONUS_PER_DAY;
}

/**
 * Standard competition ranking (1, 2, 2, 4) for descending scores.
 * Higher `score` gets a better (lower) rank number.
 */
export function computeCompetitionRanks<
  T extends { userId: string; score: number },
>(items: T[]): Array<T & { rank: number }> {
  const sorted = [...items].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.userId.localeCompare(b.userId);
  });

  let currentRank = 1;
  return sorted.map((item, idx) => {
    if (idx > 0 && item.score < sorted[idx - 1].score) {
      currentRank = idx + 1;
    }
    return { ...item, rank: currentRank };
  });
}

/**
 * Fair quality-weighted percentile rank bonus for a single AI-graded theory question.
 *
 * Why this is fairer than raw ordinal rank summing:
 * - Scales by percentile among all respondents on that question so questions with
 *   different participant counts stay comparable.
 * - Multiplies by (llmScore / 10) so a weak answer never earns full rank bonus
 *   simply because few people answered that question.
 * - Guarantees a monotonic reward: better AI score => equal or better rank bonus.
 */
export function computeQuestionRankBonus(params: {
  rank: number;
  totalRespondents: number;
  llmScore: number;
}): number {
  const { rank, totalRespondents, llmScore } = params;
  if (llmScore <= 0 || totalRespondents <= 0 || rank <= 0) return 0;

  const qualityFactor = Math.max(0, Math.min(1, llmScore / 10));
  const percentile =
    totalRespondents <= 1
      ? 1
      : Math.max(0, (totalRespondents - rank) / (totalRespondents - 1));

  return Math.round(percentile * qualityFactor * AI_RANK_BONUS_MAX);
}

/**
 * Computes total composite leaderboard score.
 */
export function computeTotalScore(parts: {
  dsaPoints: number;
  corePoints: number;
  aiRankBonus: number;
  streakBonusPoints: number;
}): number {
  return (
    Math.max(0, parts.dsaPoints) +
    Math.max(0, parts.corePoints) +
    Math.max(0, parts.aiRankBonus) +
    Math.max(0, parts.streakBonusPoints)
  );
}

/**
 * Packs primary `totalPoints` + deterministic tie-breakers into a single safe
 * IEEE 754 integer for Redis Sorted Sets (exact up to ~9,007,199 total points).
 *
 * Priority: totalPoints DESC -> effectiveStreak DESC -> dsaPoints DESC
 */
export function computeCompositeRedisScore(params: {
  totalPoints: number;
  effectiveStreak: number;
  dsaPoints: number;
}): number {
  const total = Math.max(0, Math.floor(params.totalPoints));
  const streak = Math.min(999, Math.max(0, Math.floor(params.effectiveStreak)));
  const dsa = Math.min(999_999, Math.max(0, Math.floor(params.dsaPoints)));
  return total * 1_000_000_000 + streak * 1_000_000 + dsa;
}
