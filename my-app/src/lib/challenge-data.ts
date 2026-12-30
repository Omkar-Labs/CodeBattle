import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import {
  getChallengeWindow,
  type ChallengeWindow,
} from "@/lib/challenge-schedule";

export type DailyCoreQuestionDto = {
  id: string;
  order: number;
  prompt: string;
  maxPoints: number;
  submission: {
    id: string;
    answer: string;
    score: number;
    llmScore: number;
    matchedKeywords: string[];
    missingKeywords: string[];
    feedback: string;
    evaluationSource: string;
    evaluatedAt: string;
  } | null;
};

export type DailyDsaProblemDto = {
  id: string;
  order: number;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  leetcodeSlug: string;
  leetcodeUrl: string;
  points: number;
  submission: {
    id: string;
    status: "PENDING" | "ACCEPTED" | "WRONG_ANSWER" | "TIME_LIMIT_EXCEEDED";
    pointsAwarded: number;
    language: string | null;
    runtimeMs: number | null;
    source: string;
    submittedAt: string;
  } | null;
};

export type UserArenaStats = {
  totalPoints: number;
  dsaPoints: number;
  corePoints: number;
  streakBonusPoints: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDay: number | null;
};

export type DailyChallengePayload = {
  window: ChallengeWindow;
  day: {
    id: string;
    dayNumber: number;
    phase: string;
    title: string;
    theoryContent: string;
    coreQuestions: DailyCoreQuestionDto[];
    dsaProblems: DailyDsaProblemDto[];
  };
  stats: UserArenaStats;
  usingLocalFallback: boolean;
};

export type LeaderboardEntry = {
  rank: number;
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  totalPoints: number;
  dsaPoints: number;
  corePoints: number;
  streakBonusPoints: number;
  currentStreak: number;
  longestStreak: number;
  isSeededBot: boolean;
  isCurrentUser: boolean;
};

type JsonCurriculumDay = {
  dayNumber: number;
  phase: string;
  title: string;
  theoryContent: string;
  coreQuestions: {
    order: number;
    prompt: string;
    keywords: string[];
    maxPoints: number;
  }[];
  dsaProblems: {
    order: number;
    title: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    leetcodeSlug: string;
    leetcodeUrl: string;
    points: number;
  }[];
};

function readFallbackCurriculumDay(dayNumber: number): JsonCurriculumDay | null {
  try {
    const filePath = path.join(
      process.cwd(),
      "prisma",
      "data",
      "curriculum.json"
    );
    const raw = fs.readFileSync(filePath, "utf-8");
    const days = JSON.parse(raw) as JsonCurriculumDay[];
    return days.find((d) => d.dayNumber === dayNumber) ?? days[0] ?? null;
  } catch {
    return null;
  }
}

export async function getDailyChallengeForUser(
  userId: string
): Promise<DailyChallengePayload | null> {
  const windowInfo = getChallengeWindow();

  try {
    const [day, user] = await Promise.all([
      prisma.challengeDay.findUnique({
        where: { dayNumber: windowInfo.activeDay },
        include: {
          coreQuestions: {
            orderBy: { order: "asc" },
            include: {
              submissions: {
                where: { userId },
                take: 1,
              },
            },
          },
          dsaProblems: {
            orderBy: { order: "asc" },
            include: {
              submissions: {
                where: { userId },
                take: 1,
              },
            },
          },
        },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          totalPoints: true,
          dsaPoints: true,
          corePoints: true,
          streakBonusPoints: true,
          currentStreak: true,
          longestStreak: true,
          lastActiveDay: true,
        },
      }),
    ]);

    if (day) {
      return {
        window: windowInfo,
        day: {
          id: day.id,
          dayNumber: day.dayNumber,
          phase: day.phase,
          title: day.title,
          theoryContent: day.theoryContent,
          coreQuestions: day.coreQuestions.map((q) => {
            const sub = q.submissions[0] ?? null;
            return {
              id: q.id,
              order: q.order,
              prompt: q.prompt,
              maxPoints: q.maxPoints,
              submission: sub
                ? {
                    id: sub.id,
                    answer: sub.answer,
                    score: sub.score,
                    llmScore: sub.llmScore,
                    matchedKeywords: sub.matchedKeywords,
                    missingKeywords: sub.missingKeywords,
                    feedback: sub.feedback,
                    evaluationSource: sub.evaluationSource,
                    evaluatedAt: sub.evaluatedAt.toISOString(),
                  }
                : null,
            };
          }),
          dsaProblems: day.dsaProblems.map((p) => {
            const sub = p.submissions[0] ?? null;
            return {
              id: p.id,
              order: p.order,
              title: p.title,
              difficulty: p.difficulty,
              leetcodeSlug: p.leetcodeSlug,
              leetcodeUrl: p.leetcodeUrl,
              points: p.points,
              submission: sub
                ? {
                    id: sub.id,
                    status: sub.status,
                    pointsAwarded: sub.pointsAwarded,
                    language: sub.language,
                    runtimeMs: sub.runtimeMs,
                    source: sub.source,
                    submittedAt: sub.submittedAt.toISOString(),
                  }
                : null,
            };
          }),
        },
        stats: user ?? {
          totalPoints: 0,
          dsaPoints: 0,
          corePoints: 0,
          streakBonusPoints: 0,
          currentStreak: 0,
          longestStreak: 0,
          lastActiveDay: null,
        },
        usingLocalFallback: false,
      };
    }
  } catch (err) {
    console.warn(
      "[getDailyChallengeForUser] DB query failed, falling back to local curriculum.json:",
      err
    );
  }

  // Fallback to bundled curriculum.json when DB isn't migrated/seeded yet
  const fallback = readFallbackCurriculumDay(windowInfo.activeDay);
  if (!fallback) return null;

  return {
    window: windowInfo,
    day: {
      id: `local-day-${fallback.dayNumber}`,
      dayNumber: fallback.dayNumber,
      phase: fallback.phase,
      title: fallback.title,
      theoryContent: fallback.theoryContent,
      coreQuestions: fallback.coreQuestions.map((q) => ({
        id: `local-day-${fallback.dayNumber}-q-${q.order}`,
        order: q.order,
        prompt: q.prompt,
        maxPoints: q.maxPoints,
        submission: null,
      })),
      dsaProblems: fallback.dsaProblems.map((p) => ({
        id: `local-day-${fallback.dayNumber}-p-${p.order}`,
        order: p.order,
        title: p.title,
        difficulty: p.difficulty,
        leetcodeSlug: p.leetcodeSlug,
        leetcodeUrl: p.leetcodeUrl,
        points: p.points,
        submission: null,
      })),
    },
    stats: {
      totalPoints: 0,
      dsaPoints: 0,
      corePoints: 0,
      streakBonusPoints: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDay: null,
    },
    usingLocalFallback: true,
  };
}

export async function getLeaderboardData(currentUserId?: string): Promise<{
  entries: LeaderboardEntry[];
  usingTestFallback: boolean;
}> {
  try {
    const users = await prisma.user.findMany({
      orderBy: [
        { totalPoints: "desc" },
        { currentStreak: "desc" },
        { dsaPoints: "desc" },
        { createdAt: "asc" },
      ],
      take: 50,
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        totalPoints: true,
        dsaPoints: true,
        corePoints: true,
        streakBonusPoints: true,
        currentStreak: true,
        longestStreak: true,
        isSeededBot: true,
      },
    });

    if (users.length > 0) {
      return {
        entries: users.map((u, idx) => ({
          rank: idx + 1,
          ...u,
          isCurrentUser: Boolean(currentUserId && u.id === currentUserId),
        })),
        usingTestFallback: false,
      };
    }
  } catch (err) {
    console.warn("[getLeaderboardData] DB query failed, using test preview:", err);
  }

  // Test preview fallback when DB isn't migrated/seeded yet
  return {
    usingTestFallback: true,
    entries: [
      {
        rank: 1,
        id: "preview-1",
        name: "Aarav Sharma",
        username: "aarav_opt",
        image: null,
        totalPoints: 347,
        dsaPoints: 190,
        corePoints: 112,
        streakBonusPoints: 45,
        currentStreak: 3,
        longestStreak: 3,
        isSeededBot: true,
        isCurrentUser: false,
      },
      {
        rank: 2,
        id: "preview-2",
        name: "Mira Kulkarni",
        username: "mira_k",
        image: null,
        totalPoints: 298,
        dsaPoints: 160,
        corePoints: 108,
        streakBonusPoints: 30,
        currentStreak: 2,
        longestStreak: 2,
        isSeededBot: true,
        isCurrentUser: false,
      },
      {
        rank: 3,
        id: "preview-3",
        name: "Rohan Verma",
        username: "rohan_bit",
        image: null,
        totalPoints: 256,
        dsaPoints: 130,
        corePoints: 96,
        streakBonusPoints: 30,
        currentStreak: 2,
        longestStreak: 2,
        isSeededBot: true,
        isCurrentUser: false,
      },
      {
        rank: 4,
        id: "preview-4",
        name: "Elena Vance",
        username: "elena_rs",
        image: null,
        totalPoints: 209,
        dsaPoints: 90,
        corePoints: 104,
        streakBonusPoints: 15,
        currentStreak: 1,
        longestStreak: 1,
        isSeededBot: true,
        isCurrentUser: false,
      },
    ],
  };
}
