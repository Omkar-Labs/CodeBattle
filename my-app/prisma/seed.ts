import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Difficulty } from "../src/generated/prisma/client";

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
    dsaPoints: 190,
    corePoints: 112,
    streakBonusPoints: 45,
    currentStreak: 3,
    longestStreak: 3,
    lastActiveDay: 1,
  },
  {
    id: "seed-user-2",
    name: "Mira Kulkarni",
    email: "mira.test@codebattle.dev",
    username: "mira_k",
    displayUsername: "mira_k",
    dsaPoints: 160,
    corePoints: 108,
    streakBonusPoints: 30,
    currentStreak: 2,
    longestStreak: 2,
    lastActiveDay: 1,
  },
  {
    id: "seed-user-3",
    name: "Rohan Verma",
    email: "rohan.test@codebattle.dev",
    username: "rohan_bit",
    displayUsername: "rohan_bit",
    dsaPoints: 130,
    corePoints: 96,
    streakBonusPoints: 30,
    currentStreak: 2,
    longestStreak: 2,
    lastActiveDay: 1,
  },
  {
    id: "seed-user-4",
    name: "Elena Vance",
    email: "elena.test@codebattle.dev",
    username: "elena_rs",
    displayUsername: "elena_rs",
    dsaPoints: 90,
    corePoints: 104,
    streakBonusPoints: 15,
    currentStreak: 1,
    longestStreak: 1,
    lastActiveDay: 1,
  },
  {
    id: "seed-user-5",
    name: "Kabir Nair",
    email: "kabir.test@codebattle.dev",
    username: "kabir_dp",
    displayUsername: "kabir_dp",
    dsaPoints: 90,
    corePoints: 82,
    streakBonusPoints: 15,
    currentStreak: 1,
    longestStreak: 1,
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
            points: p.points,
          },
          create: {
            dayId: savedDay.id,
            order: p.order,
            title: p.title,
            difficulty: p.difficulty,
            leetcodeSlug: p.leetcodeSlug,
            leetcodeUrl: p.leetcodeUrl,
            points: p.points,
          },
        });
      }
    }

    console.log("Seeding test leaderboard competitors...");
    for (const u of TEST_LEADERBOARD_USERS) {
      const totalPoints =
        u.dsaPoints + u.corePoints + u.streakBonusPoints;
      await prisma.user.upsert({
        where: { email: u.email },
        update: {
          name: u.name,
          username: u.username,
          displayUsername: u.displayUsername,
          dsaPoints: u.dsaPoints,
          corePoints: u.corePoints,
          streakBonusPoints: u.streakBonusPoints,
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
          dsaPoints: u.dsaPoints,
          corePoints: u.corePoints,
          streakBonusPoints: u.streakBonusPoints,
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
