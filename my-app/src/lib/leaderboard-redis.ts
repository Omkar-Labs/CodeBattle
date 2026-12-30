import { prisma } from "@/lib/prisma";
import { getChallengeWindow } from "@/lib/challenge-schedule";
import { getReadyRedis } from "@/lib/redis";
import {
  AI_RANK_BONUS_MAX,
  CORE_QUESTION_MAX_POINTS,
  DIFFICULTY_POINTS,
  STREAK_BONUS_PER_DAY,
  computeCompositeRedisScore,
  computeEffectiveStreak,
  computeStreakBonus,
  computeTotalScore,
  getDifficultyPoints,
} from "@/lib/scoring-constants";

export type LeaderboardSort = "total" | "dsa" | "ai" | "streak";
export type LeaderboardSource = "REDIS" | "POSTGRES" | "PREVIEW";

export type LeaderboardEntry = {
  rank: number;
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  totalPoints: number;
  dsaPoints: number;
  corePoints: number;
  aiRankBonus: number;
  aiScoreTotal: number;
  aiAvgScore: number;
  aiAvgRank: number | null;
  aiQuestionsAnswered: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  streakBonusPoints: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDay: number | null;
  streakBroken: boolean;
  isSeededBot: boolean;
  isCurrentUser: boolean;
};

export type LeaderboardQueryOptions = {
  scope?: string;
  sort?: LeaderboardSort;
  search?: string;
  includeBots?: boolean;
  page?: number;
  pageSize?: number;
  currentUserId?: string;
};

export type LeaderboardResponse = {
  entries: LeaderboardEntry[];
  podium: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  meta: {
    scope: string;
    sort: LeaderboardSort;
    source: LeaderboardSource;
    redisConnected: boolean;
    activeDay: number;
    startDateIso: string;
    isTestMode: boolean;
    syncedAt: string;
    hasTestBots: boolean;
    scoringFormula: {
      easy: number;
      medium: number;
      hard: number;
      streakPerDay: number;
      coreMaxPoints: number;
      aiRankBonusMax: number;
    };
  };
};

export type RedisLeaderboardUserSnapshot = {
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  totalPoints: number;
  dsaPoints: number;
  corePoints: number;
  aiRankBonus: number;
  aiAvgScore: number;
  aiAvgRank: number | null;
  aiQuestionsAnswered: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  streakBonusPoints: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDay: number | null;
  isSeededBot: boolean;
};

const REDIS_SYNC_TTL_SECONDS = 60;
const KEY_PREFIX = "cb:lb";

function normalizeScope(scope?: string): string {
  const clean = (scope ?? "global").trim().toLowerCase();
  if (!clean || !/^[a-z0-9_-]{1,48}$/.test(clean)) return "global";
  return clean;
}

function getKeys(scope: string) {
  const s = normalizeScope(scope);
  return {
    total: `${KEY_PREFIX}:${s}:total`,
    dsa: `${KEY_PREFIX}:${s}:dsa`,
    ai: `${KEY_PREFIX}:${s}:ai`,
    streak: `${KEY_PREFIX}:${s}:streak`,
    syncedAt: `${KEY_PREFIX}:${s}:syncedAt`,
    meta: (userId: string) => `${KEY_PREFIX}:${s}:meta:${userId}`,
    metaPattern: `${KEY_PREFIX}:${s}:meta:*`,
    questionRanks: (questionId: string) => `cb:q:${questionId}:ranks`,
  };
}

function serializeSnapshot(u: RedisLeaderboardUserSnapshot): Record<string, string> {
  return {
    id: u.id,
    name: u.name,
    username: u.username ?? "",
    image: u.image ?? "",
    totalPoints: String(u.totalPoints),
    dsaPoints: String(u.dsaPoints),
    corePoints: String(u.corePoints),
    aiRankBonus: String(u.aiRankBonus),
    aiAvgScore: String(u.aiAvgScore),
    aiAvgRank: u.aiAvgRank === null ? "" : String(u.aiAvgRank),
    aiQuestionsAnswered: String(u.aiQuestionsAnswered),
    easySolved: String(u.easySolved),
    mediumSolved: String(u.mediumSolved),
    hardSolved: String(u.hardSolved),
    streakBonusPoints: String(u.streakBonusPoints),
    currentStreak: String(u.currentStreak),
    longestStreak: String(u.longestStreak),
    lastActiveDay: u.lastActiveDay === null ? "" : String(u.lastActiveDay),
    isSeededBot: u.isSeededBot ? "1" : "0",
  };
}

function deserializeSnapshot(
  raw: Record<string, string>,
  activeDay: number
): Omit<LeaderboardEntry, "rank" | "isCurrentUser"> | null {
  if (!raw || !raw.id) return null;

  const dsaPoints = Number(raw.dsaPoints ?? 0) || 0;
  const corePoints = Number(raw.corePoints ?? 0) || 0;
  const aiRankBonus = Number(raw.aiRankBonus ?? 0) || 0;
  const storedStreak = Number(raw.currentStreak ?? 0) || 0;
  const lastActiveDay = raw.lastActiveDay ? Number(raw.lastActiveDay) : null;
  const isSeededBot = raw.isSeededBot === "1";

  // Seeded bots keep preview streak intact in Test Mode; real users decay immediately if they miss a day
  const effectiveStreak = isSeededBot
    ? storedStreak
    : computeEffectiveStreak(storedStreak, lastActiveDay, activeDay);
  const streakBonusPoints = computeStreakBonus(effectiveStreak);
  const streakBroken = !isSeededBot && storedStreak > 0 && effectiveStreak === 0;
  const totalPoints = computeTotalScore({
    dsaPoints,
    corePoints,
    aiRankBonus,
    streakBonusPoints,
  });

  return {
    id: raw.id,
    name: raw.name || "Competitor",
    username: raw.username || null,
    image: raw.image || null,
    totalPoints,
    dsaPoints,
    corePoints,
    aiRankBonus,
    aiScoreTotal: corePoints + aiRankBonus,
    aiAvgScore: Number(raw.aiAvgScore ?? 0) || 0,
    aiAvgRank: raw.aiAvgRank ? Number(raw.aiAvgRank) : null,
    aiQuestionsAnswered: Number(raw.aiQuestionsAnswered ?? 0) || 0,
    easySolved: Number(raw.easySolved ?? 0) || 0,
    mediumSolved: Number(raw.mediumSolved ?? 0) || 0,
    hardSolved: Number(raw.hardSolved ?? 0) || 0,
    streakBonusPoints,
    currentStreak: effectiveStreak,
    longestStreak: Number(raw.longestStreak ?? 0) || 0,
    lastActiveDay,
    streakBroken,
    isSeededBot,
  };
}

function getSortScore(
  entry: Omit<LeaderboardEntry, "rank" | "isCurrentUser">,
  sort: LeaderboardSort
): number {
  switch (sort) {
    case "dsa":
      return computeCompositeRedisScore({
        totalPoints: entry.dsaPoints,
        effectiveStreak: entry.currentStreak,
        dsaPoints: entry.totalPoints,
      });
    case "ai":
      return computeCompositeRedisScore({
        totalPoints: entry.aiScoreTotal,
        effectiveStreak: entry.aiRankBonus,
        dsaPoints: Math.round(entry.aiAvgScore * 100),
      });
    case "streak":
      return computeCompositeRedisScore({
        totalPoints: entry.currentStreak,
        effectiveStreak: entry.longestStreak,
        dsaPoints: entry.totalPoints,
      });
    case "total":
    default:
      return computeCompositeRedisScore({
        totalPoints: entry.totalPoints,
        effectiveStreak: entry.currentStreak,
        dsaPoints: entry.dsaPoints,
      });
  }
}

function compareEntries(
  a: Omit<LeaderboardEntry, "rank" | "isCurrentUser">,
  b: Omit<LeaderboardEntry, "rank" | "isCurrentUser">,
  sort: LeaderboardSort
): number {
  const diff = getSortScore(b, sort) - getSortScore(a, sort);
  if (diff !== 0) return diff;
  return a.id.localeCompare(b.id);
}

/**
 * Updates a single user's entry across all Redis leaderboard sorted sets + metadata hash.
 */
export async function updateUserInRedisLeaderboard(
  snapshot: RedisLeaderboardUserSnapshot,
  scope: string = "global"
): Promise<boolean> {
  const redis = await getReadyRedis();
  if (!redis) return false;

  try {
    const keys = getKeys(scope);
    const totalScore = computeCompositeRedisScore({
      totalPoints: snapshot.totalPoints,
      effectiveStreak: snapshot.currentStreak,
      dsaPoints: snapshot.dsaPoints,
    });
    const dsaScore = computeCompositeRedisScore({
      totalPoints: snapshot.dsaPoints,
      effectiveStreak: snapshot.currentStreak,
      dsaPoints: snapshot.totalPoints,
    });
    const aiScore = computeCompositeRedisScore({
      totalPoints: snapshot.corePoints + snapshot.aiRankBonus,
      effectiveStreak: snapshot.aiRankBonus,
      dsaPoints: Math.round(snapshot.aiAvgScore * 100),
    });
    const streakScore = computeCompositeRedisScore({
      totalPoints: snapshot.currentStreak,
      effectiveStreak: snapshot.longestStreak,
      dsaPoints: snapshot.totalPoints,
    });

    const pipe = redis.pipeline();
    pipe.zadd(keys.total, totalScore, snapshot.id);
    pipe.zadd(keys.dsa, dsaScore, snapshot.id);
    pipe.zadd(keys.ai, aiScore, snapshot.id);
    pipe.zadd(keys.streak, streakScore, snapshot.id);
    pipe.hset(keys.meta(snapshot.id), serializeSnapshot(snapshot));
    await pipe.exec();
    return true;
  } catch (err) {
    console.warn("[updateUserInRedisLeaderboard] Failed:", err);
    return false;
  }
}

/**
 * Stores a user's AI score for a single theory question in its Redis Sorted Set
 * so per-question AI rankings are fast and inspectable.
 */
export async function updateQuestionRankInRedis(
  questionId: string,
  entries: Array<{ userId: string; llmScore: number }>
): Promise<boolean> {
  const redis = await getReadyRedis();
  if (!redis) return false;

  try {
    const key = `cb:q:${questionId}:ranks`;
    const pipe = redis.pipeline();
    pipe.del(key);
    if (entries.length > 0) {
      const args: Array<string | number> = [];
      for (const e of entries) {
        args.push(e.llmScore, e.userId);
      }
      pipe.zadd(key, ...args);
    }
    await pipe.exec();
    return true;
  } catch (err) {
    console.warn("[updateQuestionRankInRedis] Failed:", err);
    return false;
  }
}

/**
 * Invalidates cached leaderboard keys so the next read re-hydrates from PostgreSQL.
 */
export async function invalidateLeaderboardCache(scope: string = "global"): Promise<void> {
  const redis = await getReadyRedis();
  if (!redis) return;

  try {
    const keys = getKeys(scope);
    await redis.del(keys.syncedAt);
  } catch {
    // Non-fatal
  }
}

/**
 * Loads all competitor snapshots from PostgreSQL with live effective-streak
 * recalculation (so stale streaks drop to 0 immediately when a day is missed).
 */
async function loadSnapshotsFromPostgres(
  activeDay: number
): Promise<RedisLeaderboardUserSnapshot[] | null> {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        dsaPoints: true,
        corePoints: true,
        aiRankBonus: true,
        aiAvgScore: true,
        aiAvgRank: true,
        aiQuestionsAnswered: true,
        easySolved: true,
        mediumSolved: true,
        hardSolved: true,
        currentStreak: true,
        longestStreak: true,
        lastActiveDay: true,
        isSeededBot: true,
      },
      take: 500,
    });

    return users.map((u) => {
      const effectiveStreak = u.isSeededBot
        ? u.currentStreak
        : computeEffectiveStreak(u.currentStreak, u.lastActiveDay, activeDay);
      const streakBonusPoints = computeStreakBonus(effectiveStreak);
      const totalPoints = computeTotalScore({
        dsaPoints: u.dsaPoints,
        corePoints: u.corePoints,
        aiRankBonus: u.aiRankBonus,
        streakBonusPoints,
      });

      return {
        id: u.id,
        name: u.name,
        username: u.username,
        image: u.image,
        totalPoints,
        dsaPoints: u.dsaPoints,
        corePoints: u.corePoints,
        aiRankBonus: u.aiRankBonus,
        aiAvgScore: Number(u.aiAvgScore.toFixed(2)),
        aiAvgRank: u.aiAvgRank === null ? null : Number(u.aiAvgRank.toFixed(2)),
        aiQuestionsAnswered: u.aiQuestionsAnswered,
        easySolved: u.easySolved,
        mediumSolved: u.mediumSolved,
        hardSolved: u.hardSolved,
        streakBonusPoints,
        currentStreak: effectiveStreak,
        longestStreak: u.longestStreak,
        lastActiveDay: u.lastActiveDay,
        isSeededBot: u.isSeededBot,
      };
    });
  } catch (err) {
    console.warn("[loadSnapshotsFromPostgres] DB query failed:", err);
    return null;
  }
}

/**
 * Hydrates Redis sorted sets & metadata hashes from PostgreSQL.
 */
export async function syncLeaderboardToRedis(
  scope: string = "global",
  activeDay?: number
): Promise<{ synced: boolean; count: number }> {
  const redis = await getReadyRedis();
  if (!redis) return { synced: false, count: 0 };

  const effectiveDay = activeDay ?? getChallengeWindow().activeDay;
  const snapshots = await loadSnapshotsFromPostgres(effectiveDay);
  if (!snapshots) return { synced: false, count: 0 };

  try {
    const keys = getKeys(scope);
    const pipe = redis.pipeline();
    pipe.del(keys.total, keys.dsa, keys.ai, keys.streak);

    for (const s of snapshots) {
      pipe.zadd(
        keys.total,
        computeCompositeRedisScore({
          totalPoints: s.totalPoints,
          effectiveStreak: s.currentStreak,
          dsaPoints: s.dsaPoints,
        }),
        s.id
      );
      pipe.zadd(
        keys.dsa,
        computeCompositeRedisScore({
          totalPoints: s.dsaPoints,
          effectiveStreak: s.currentStreak,
          dsaPoints: s.totalPoints,
        }),
        s.id
      );
      pipe.zadd(
        keys.ai,
        computeCompositeRedisScore({
          totalPoints: s.corePoints + s.aiRankBonus,
          effectiveStreak: s.aiRankBonus,
          dsaPoints: Math.round(s.aiAvgScore * 100),
        }),
        s.id
      );
      pipe.zadd(
        keys.streak,
        computeCompositeRedisScore({
          totalPoints: s.currentStreak,
          effectiveStreak: s.longestStreak,
          dsaPoints: s.totalPoints,
        }),
        s.id
      );
      pipe.hset(keys.meta(s.id), serializeSnapshot(s));
    }

    pipe.set(keys.syncedAt, new Date().toISOString(), "EX", REDIS_SYNC_TTL_SECONDS);
    await pipe.exec();

    return { synced: true, count: snapshots.length };
  } catch (err) {
    console.warn("[syncLeaderboardToRedis] Pipeline failed:", err);
    return { synced: false, count: 0 };
  }
}

/**
 * Deterministic preview leaderboard calculated using the exact new scoring rules
 * (`EASY: 10, MEDIUM: 50, HARD: 100`, `streak * 5`, quality-weighted AI rank bonus).
 * Used only when PostgreSQL is empty / not pushed yet.
 */
function buildPreviewSnapshots(): RedisLeaderboardUserSnapshot[] {
  const rows: Array<{
    id: string;
    name: string;
    username: string;
    easySolved: number;
    mediumSolved: number;
    hardSolved: number;
    corePoints: number;
    aiRankBonus: number;
    aiAvgScore: number;
    aiAvgRank: number;
    aiQuestionsAnswered: number;
    currentStreak: number;
    longestStreak: number;
    lastActiveDay: number;
  }> = [
    {
      id: "preview-1",
      name: "Aarav Sharma",
      username: "aarav_opt",
      easySolved: 10,
      mediumSolved: 7,
      hardSolved: 3,
      corePoints: 114,
      aiRankBonus: 28,
      aiAvgScore: 9.5,
      aiAvgRank: 1.3,
      aiQuestionsAnswered: 3,
      currentStreak: 10,
      longestStreak: 10,
      lastActiveDay: 1,
    },
    {
      id: "preview-2",
      name: "Mira Kulkarni",
      username: "mira_k",
      easySolved: 9,
      mediumSolved: 6,
      hardSolved: 2,
      corePoints: 108,
      aiRankBonus: 22,
      aiAvgScore: 9.0,
      aiAvgRank: 2.0,
      aiQuestionsAnswered: 3,
      currentStreak: 8,
      longestStreak: 8,
      lastActiveDay: 1,
    },
    {
      id: "preview-3",
      name: "Rohan Verma",
      username: "rohan_bit",
      easySolved: 8,
      mediumSolved: 5,
      hardSolved: 2,
      corePoints: 98,
      aiRankBonus: 16,
      aiAvgScore: 8.2,
      aiAvgRank: 2.7,
      aiQuestionsAnswered: 3,
      currentStreak: 6,
      longestStreak: 6,
      lastActiveDay: 1,
    },
    {
      id: "preview-4",
      name: "Elena Vance",
      username: "elena_rs",
      easySolved: 6,
      mediumSolved: 4,
      hardSolved: 1,
      corePoints: 105,
      aiRankBonus: 20,
      aiAvgScore: 8.8,
      aiAvgRank: 2.3,
      aiQuestionsAnswered: 3,
      currentStreak: 4,
      longestStreak: 4,
      lastActiveDay: 1,
    },
    {
      id: "preview-5",
      name: "Kabir Nair",
      username: "kabir_dp",
      easySolved: 5,
      mediumSolved: 3,
      hardSolved: 1,
      corePoints: 86,
      aiRankBonus: 9,
      aiAvgScore: 7.2,
      aiAvgRank: 4.0,
      aiQuestionsAnswered: 3,
      currentStreak: 0,
      longestStreak: 5,
      lastActiveDay: 1,
    },
    {
      id: "preview-6",
      name: "Ananya Iyer",
      username: "ananya_sys",
      easySolved: 4,
      mediumSolved: 2,
      hardSolved: 1,
      corePoints: 76,
      aiRankBonus: 6,
      aiAvgScore: 6.3,
      aiAvgRank: 4.7,
      aiQuestionsAnswered: 3,
      currentStreak: 3,
      longestStreak: 3,
      lastActiveDay: 1,
    },
  ];

  return rows.map((r) => {
    const dsaPoints =
      r.easySolved * getDifficultyPoints("EASY") +
      r.mediumSolved * getDifficultyPoints("MEDIUM") +
      r.hardSolved * getDifficultyPoints("HARD");
    const streakBonusPoints = computeStreakBonus(r.currentStreak);
    const totalPoints = computeTotalScore({
      dsaPoints,
      corePoints: r.corePoints,
      aiRankBonus: r.aiRankBonus,
      streakBonusPoints,
    });

    return {
      id: r.id,
      name: r.name,
      username: r.username,
      image: null,
      totalPoints,
      dsaPoints,
      corePoints: r.corePoints,
      aiRankBonus: r.aiRankBonus,
      aiAvgScore: r.aiAvgScore,
      aiAvgRank: r.aiAvgRank,
      aiQuestionsAnswered: r.aiQuestionsAnswered,
      easySolved: r.easySolved,
      mediumSolved: r.mediumSolved,
      hardSolved: r.hardSolved,
      streakBonusPoints,
      currentStreak: r.currentStreak,
      longestStreak: r.longestStreak,
      lastActiveDay: r.lastActiveDay,
      isSeededBot: true,
    };
  });
}

function finalizeLeaderboardResponse(params: {
  allItems: Array<Omit<LeaderboardEntry, "rank" | "isCurrentUser">>;
  source: LeaderboardSource;
  redisConnected: boolean;
  scope: string;
  sort: LeaderboardSort;
  search: string;
  includeBots: boolean;
  page: number;
  pageSize: number;
  currentUserId?: string;
  syncedAt: string;
}): LeaderboardResponse {
  const windowInfo = getChallengeWindow();
  const hasTestBots = params.allItems.some((item) => item.isSeededBot);

  const visiblePool = params.includeBots
    ? params.allItems
    : params.allItems.filter((item) => !item.isSeededBot);

  const sortedPool = [...visiblePool].sort((a, b) =>
    compareEntries(a, b, params.sort)
  );

  // Rank everyone against the visible cohort before applying search filtering
  const rankedPool: LeaderboardEntry[] = sortedPool.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    isCurrentUser: Boolean(params.currentUserId && item.id === params.currentUserId),
  }));

  const podium = rankedPool.slice(0, 3);
  const currentUser =
    rankedPool.find((entry) => entry.isCurrentUser) ?? null;

  const q = params.search.trim().toLowerCase();
  const filtered = q
    ? rankedPool.filter(
        (entry) =>
          entry.name.toLowerCase().includes(q) ||
          (entry.username ?? "").toLowerCase().includes(q)
      )
    : rankedPool;

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / params.pageSize));
  const safePage = Math.max(1, Math.min(params.page, totalPages));
  const start = (safePage - 1) * params.pageSize;
  const entries = filtered.slice(start, start + params.pageSize);

  return {
    entries,
    podium,
    currentUser,
    pagination: {
      page: safePage,
      pageSize: params.pageSize,
      totalItems,
      totalPages,
    },
    meta: {
      scope: params.scope,
      sort: params.sort,
      source: params.source,
      redisConnected: params.redisConnected,
      activeDay: windowInfo.activeDay,
      startDateIso: windowInfo.startDateIso,
      isTestMode: windowInfo.isTestMode,
      syncedAt: params.syncedAt,
      hasTestBots,
      scoringFormula: {
        easy: DIFFICULTY_POINTS.EASY,
        medium: DIFFICULTY_POINTS.MEDIUM,
        hard: DIFFICULTY_POINTS.HARD,
        streakPerDay: STREAK_BONUS_PER_DAY,
        coreMaxPoints: CORE_QUESTION_MAX_POINTS,
        aiRankBonusMax: AI_RANK_BONUS_MAX,
      },
    },
  };
}

/**
 * Primary leaderboard query engine:
 *   1. Reads sorted sets + hashes from Redis (`ioredis`) when connected and warm
 *   2. Falls back to PostgreSQL (and warms Redis when reachable)
 *   3. Falls back to realistic preview standings if the DB hasn't been seeded yet
 */
export async function getLeaderboard(
  options: LeaderboardQueryOptions = {}
): Promise<LeaderboardResponse> {
  const scope = normalizeScope(options.scope);
  const sort: LeaderboardSort = options.sort ?? "total";
  const search = options.search ?? "";
  const includeBots = options.includeBots ?? true;
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const pageSize = Math.max(1, Math.min(100, Math.floor(options.pageSize ?? 10)));
  const windowInfo = getChallengeWindow();

  const redis = await getReadyRedis();
  if (redis) {
    try {
      const keys = getKeys(scope);
      let syncedAt = await redis.get(keys.syncedAt);

      if (!syncedAt) {
        const result = await syncLeaderboardToRedis(scope, windowInfo.activeDay);
        if (result.synced) {
          syncedAt = new Date().toISOString();
        }
      }

      const sortKey = keys[sort];
      let userIds = await redis.zrevrange(sortKey, 0, -1);

      // If the signed-in user just registered and isn't in the cached sorted set yet,
      // refresh Redis automatically so they always see their rank immediately.
      if (
        options.currentUserId &&
        userIds.length > 0 &&
        !userIds.includes(options.currentUserId)
      ) {
        const resynced = await syncLeaderboardToRedis(scope, windowInfo.activeDay);
        if (resynced.synced) {
          syncedAt = new Date().toISOString();
          userIds = await redis.zrevrange(sortKey, 0, -1);
        }
      }

      if (userIds.length > 0) {
        const pipe = redis.pipeline();
        for (const id of userIds) {
          pipe.hgetall(keys.meta(id));
        }
        const results = await pipe.exec();

        const items: Array<Omit<LeaderboardEntry, "rank" | "isCurrentUser">> = [];
        for (const entry of results ?? []) {
          const [err, hash] = entry;
          if (err || !hash || typeof hash !== "object") continue;
          const parsed = deserializeSnapshot(
            hash as Record<string, string>,
            windowInfo.activeDay
          );
          if (parsed) items.push(parsed);
        }

        if (items.length > 0) {
          return finalizeLeaderboardResponse({
            allItems: items,
            source: "REDIS",
            redisConnected: true,
            scope,
            sort,
            search,
            includeBots,
            page,
            pageSize,
            currentUserId: options.currentUserId,
            syncedAt: syncedAt ?? new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      console.warn("[getLeaderboard] Redis read failed, falling back to DB:", err);
    }
  }

  // Fallback 2: PostgreSQL directly
  const dbSnapshots = await loadSnapshotsFromPostgres(windowInfo.activeDay);
  if (dbSnapshots && dbSnapshots.length > 0) {
    const items = dbSnapshots.map((s) => ({
      id: s.id,
      name: s.name,
      username: s.username,
      image: s.image,
      totalPoints: s.totalPoints,
      dsaPoints: s.dsaPoints,
      corePoints: s.corePoints,
      aiRankBonus: s.aiRankBonus,
      aiScoreTotal: s.corePoints + s.aiRankBonus,
      aiAvgScore: s.aiAvgScore,
      aiAvgRank: s.aiAvgRank,
      aiQuestionsAnswered: s.aiQuestionsAnswered,
      easySolved: s.easySolved,
      mediumSolved: s.mediumSolved,
      hardSolved: s.hardSolved,
      streakBonusPoints: s.streakBonusPoints,
      currentStreak: s.currentStreak,
      longestStreak: s.longestStreak,
      lastActiveDay: s.lastActiveDay,
      streakBroken:
        !s.isSeededBot && s.currentStreak === 0 && s.longestStreak > 0 && s.lastActiveDay !== null,
      isSeededBot: s.isSeededBot,
    }));

    return finalizeLeaderboardResponse({
      allItems: items,
      source: "POSTGRES",
      redisConnected: Boolean(redis),
      scope,
      sort,
      search,
      includeBots,
      page,
      pageSize,
      currentUserId: options.currentUserId,
      syncedAt: new Date().toISOString(),
    });
  }

  // Fallback 3: Offline preview data computed with the exact official formula
  const preview = buildPreviewSnapshots().map((s) => ({
    id: s.id,
    name: s.name,
    username: s.username,
    image: s.image,
    totalPoints: s.totalPoints,
    dsaPoints: s.dsaPoints,
    corePoints: s.corePoints,
    aiRankBonus: s.aiRankBonus,
    aiScoreTotal: s.corePoints + s.aiRankBonus,
    aiAvgScore: s.aiAvgScore,
    aiAvgRank: s.aiAvgRank,
    aiQuestionsAnswered: s.aiQuestionsAnswered,
    easySolved: s.easySolved,
    mediumSolved: s.mediumSolved,
    hardSolved: s.hardSolved,
    streakBonusPoints: s.streakBonusPoints,
    currentStreak: s.currentStreak,
    longestStreak: s.longestStreak,
    lastActiveDay: s.lastActiveDay,
    streakBroken: s.currentStreak === 0 && s.longestStreak > 0,
    isSeededBot: s.isSeededBot,
  }));

  return finalizeLeaderboardResponse({
    allItems: preview,
    source: "PREVIEW",
    redisConnected: Boolean(redis),
    scope,
    sort,
    search,
    includeBots,
    page,
    pageSize,
    currentUserId: options.currentUserId,
    syncedAt: new Date().toISOString(),
  });
}
