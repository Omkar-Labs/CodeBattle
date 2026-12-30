import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth-session";
import { getChallengeWindow } from "@/lib/challenge-schedule";
import { getReadyRedis } from "@/lib/redis";
import {
  computeEffectiveStreak,
  computeStreakBonus,
} from "@/lib/scoring-constants";

export type QuestionRankBreakdownItem = {
  questionId: string;
  dayNumber: number;
  order: number;
  prompt: string;
  llmScore: number;
  qualityPoints: number;
  maxPoints: number;
  aiRank: number | null;
  aiRankPoints: number;
  totalRespondents: number;
  evaluationSource: string;
  evaluatedAt: string;
};

/**
 * GET /api/leaderboard/me
 * Returns the authenticated user's detailed AI theory question rankings and
 * current streak/bonus calculation breakdown.
 */
export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const windowInfo = getChallengeWindow();

  try {
    const [user, coreSubs] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          currentStreak: true,
          longestStreak: true,
          lastActiveDay: true,
          dsaPoints: true,
          corePoints: true,
          aiRankBonus: true,
          aiAvgScore: true,
          aiAvgRank: true,
          easySolved: true,
          mediumSolved: true,
          hardSolved: true,
        },
      }),
      prisma.coreSubmission.findMany({
        where: { userId: session.user.id },
        orderBy: [{ question: { day: { dayNumber: "desc" } } }, { evaluatedAt: "desc" }],
        take: 30,
        select: {
          questionId: true,
          score: true,
          llmScore: true,
          aiRank: true,
          aiRankPoints: true,
          evaluationSource: true,
          evaluatedAt: true,
          question: {
            select: {
              order: true,
              prompt: true,
              maxPoints: true,
              day: { select: { dayNumber: true } },
            },
          },
        },
      }),
    ]);

    const questionIds = coreSubs.map((s) => s.questionId);
    const respondentCounts =
      questionIds.length > 0
        ? await prisma.coreSubmission.groupBy({
            by: ["questionId"],
            where: { questionId: { in: questionIds } },
            _count: { _all: true },
          })
        : [];

    const countMap = new Map(
      respondentCounts.map((r) => [r.questionId, r._count._all])
    );

    const redis = await getReadyRedis();
    const breakdown: QuestionRankBreakdownItem[] = [];

    for (const s of coreSubs) {
      let totalRespondents = countMap.get(s.questionId) ?? 1;
      if (redis) {
        const redisCount = await redis
          .zcard(`cb:q:${s.questionId}:ranks`)
          .catch(() => 0);
        if (redisCount > totalRespondents) {
          totalRespondents = redisCount;
        }
      }

      breakdown.push({
        questionId: s.questionId,
        dayNumber: s.question.day.dayNumber,
        order: s.question.order,
        prompt: s.question.prompt,
        llmScore: s.llmScore,
        qualityPoints: s.score,
        maxPoints: s.question.maxPoints,
        aiRank: s.aiRank,
        aiRankPoints: s.aiRankPoints,
        totalRespondents,
        evaluationSource: s.evaluationSource,
        evaluatedAt: s.evaluatedAt.toISOString(),
      });
    }

    const effectiveStreak = user
      ? computeEffectiveStreak(
          user.currentStreak,
          user.lastActiveDay,
          windowInfo.activeDay
        )
      : 0;
    const streakBonusPoints = computeStreakBonus(effectiveStreak);

    return NextResponse.json({
      streak: {
        storedStreak: user?.currentStreak ?? 0,
        effectiveStreak,
        longestStreak: user?.longestStreak ?? 0,
        lastActiveDay: user?.lastActiveDay ?? null,
        activeDay: windowInfo.activeDay,
        streakBonusPoints,
        streakBroken: Boolean(
          user && user.currentStreak > 0 && effectiveStreak === 0
        ),
      },
      questionRankings: breakdown,
      source: redis ? "REDIS" : "POSTGRES",
    });
  } catch (err) {
    console.warn("[GET /api/leaderboard/me] DB unavailable:", err);
    return NextResponse.json({
      streak: {
        storedStreak: 0,
        effectiveStreak: 0,
        longestStreak: 0,
        lastActiveDay: null,
        activeDay: windowInfo.activeDay,
        streakBonusPoints: 0,
        streakBroken: false,
      },
      questionRankings: [],
      source: "PREVIEW",
    });
  }
}
