import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Difficulty } from "../src/generated/prisma/client";
import {
  computeStreakBonus,
  computeTotalScore,
  getDifficultyPoints,
} from "../src/lib/scoring-constants";

type SeedCoreQuestion = {
  order: number;
  prompt: string;
  keywords: string[];
  maxPoints: number;
};

type SeedDsaProblem = {
  order: number;
  title: string;
  difficulty: Difficulty;
  leetcodeSlug: string;
  leetcodeUrl: string;
  points: number;
};

type SeedDay = {
  dayNumber: number;
  phase: string;
  title: string;
  theoryContent: string;
  coreQuestions: SeedCoreQuestion[];
  dsaProblems: SeedDsaProblem[];
};

const TEST_LEADERBOARD_USERS = [
  {
    id: "seed-user-1",
    name: "Aarav Sharma",
    email: "aarav.test@codebattle.dev",
    username: "aarav_opt",
    displayUsername: "aarav_opt",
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
    id: "seed-user-2",
    name: "Mira Kulkarni",
    email: "mira.test@codebattle.dev",
    username: "mira_k",
    displayUsername: "mira_k",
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
    id: "seed-user-3",
    name: "Rohan Verma",
    email: "rohan.test@codebattle.dev",
    username: "rohan_bit",
    displayUsername: "rohan_bit",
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
    id: "seed-user-4",
    name: "Elena Vance",
    email: "elena.test@codebattle.dev",
    username: "elena_rs",
    displayUsername: "elena_rs",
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
    id: "seed-user-5",
    name: "Kabir Nair",
    email: "kabir.test@codebattle.dev",
    username: "kabir_dp",
    displayUsername: "kabir_dp",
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
];

async function main() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL or DATABASE_URL_UNPOOLED must be set.");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const curriculumPath = path.join(
      process.cwd(),
      "prisma",
      "data",
      "curriculum.json"
    );
    const raw = fs.readFileSync(curriculumPath, "utf-8");
    const days = JSON.parse(raw) as SeedDay[];

    console.log(`Seeding ${days.length} challenge days...`);

    for (const day of days) {
      const savedDay = await prisma.challengeDay.upsert({
        where: { dayNumber: day.dayNumber },
        update: {
          phase: day.phase,
          title: day.title,
          theoryContent: day.theoryContent,
        },
        create: {
          dayNumber: day.dayNumber,
          phase: day.phase,
          title: day.title,
          theoryContent: day.theoryContent,
        },
      });

      for (const q of day.coreQuestions) {
        await prisma.coreQuestion.upsert({
          where: {
            dayId_order: {
              dayId: savedDay.id,
              order: q.order,
            },
          },
          update: {
            prompt: q.prompt,
            keywords: q.keywords,
            maxPoints: q.maxPoints,
          },
          create: {
            dayId: savedDay.id,
            order: q.order,
            prompt: q.prompt,
            keywords: q.keywords,
            maxPoints: q.maxPoints,
          },
        });
      }

      for (const p of day.dsaProblems) {
        await prisma.dsaProblem.upsert({
          where: {
            dayId_order: {
              dayId: savedDay.id,
              order: p.order,
            },
          },
          update: {
            title: p.title,
            difficulty: p.difficulty,
            leetcodeSlug: p.leetcodeSlug,
            leetcodeUrl: p.leetcodeUrl,
            points: getDifficultyPoints(p.difficulty),
          },
          create: {
            dayId: savedDay.id,
            order: p.order,
            title: p.title,
            difficulty: p.difficulty,
            leetcodeSlug: p.leetcodeSlug,
            leetcodeUrl: p.leetcodeUrl,
            points: getDifficultyPoints(p.difficulty),
          },
        });
      }
    }

    console.log("Seeding test leaderboard competitors...");
    for (const u of TEST_LEADERBOARD_USERS) {
      const dsaPoints =
        u.easySolved * getDifficultyPoints("EASY") +
        u.mediumSolved * getDifficultyPoints("MEDIUM") +
        u.hardSolved * getDifficultyPoints("HARD");
      const streakBonusPoints = computeStreakBonus(u.currentStreak);
      const totalPoints = computeTotalScore({
        dsaPoints,
        corePoints: u.corePoints,
        aiRankBonus: u.aiRankBonus,
        streakBonusPoints,
      });

      await prisma.user.upsert({
        where: { email: u.email },
        update: {
          name: u.name,
          username: u.username,
          displayUsername: u.displayUsername,
          dsaPoints,
          corePoints: u.corePoints,
          aiRankBonus: u.aiRankBonus,
          aiAvgScore: u.aiAvgScore,
          aiAvgRank: u.aiAvgRank,
          aiQuestionsAnswered: u.aiQuestionsAnswered,
          easySolved: u.easySolved,
          mediumSolved: u.mediumSolved,
          hardSolved: u.hardSolved,
          streakBonusPoints,
          totalPoints,
          currentStreak: u.currentStreak,
          longestStreak: u.longestStreak,
          lastActiveDay: u.lastActiveDay,
          isSeededBot: true,
        },
        create: {
          id: u.id,
          name: u.name,
          email: u.email,
          emailVerified: true,
          username: u.username,
          displayUsername: u.displayUsername,
          dsaPoints,
          corePoints: u.corePoints,
          aiRankBonus: u.aiRankBonus,
          aiAvgScore: u.aiAvgScore,
          aiAvgRank: u.aiAvgRank,
          aiQuestionsAnswered: u.aiQuestionsAnswered,
          easySolved: u.easySolved,
          mediumSolved: u.mediumSolved,
          hardSolved: u.hardSolved,
          streakBonusPoints,
          totalPoints,
          currentStreak: u.currentStreak,
          longestStreak: u.longestStreak,
          lastActiveDay: u.lastActiveDay,
          isSeededBot: true,
        },
      });
    }

    console.log("Seed completed successfully.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
