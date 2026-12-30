import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth-session";
import { checkDayAccess, getChallengeWindow } from "@/lib/challenge-schedule";
import { syncUserPointsAndStreak } from "@/lib/scoring";
import { getDifficultyPoints } from "@/lib/scoring-constants";

const dsaSubmissionSchema = z
  .object({
    problemId: z.string().min(1).optional(),
    leetcodeSlug: z.string().min(1).optional(),
    status: z
      .enum(["PENDING", "ACCEPTED", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED"])
      .default("ACCEPTED"),
    leetcodeSubmissionId: z.string().max(120).optional(),
    language: z.string().max(40).optional(),
    runtimeMs: z.number().int().min(0).max(60000).optional(),
    source: z.enum(["EXTENSION", "TEST_SIMULATED"]).default("EXTENSION"),
  })
  .refine((d) => Boolean(d.problemId || d.leetcodeSlug), {
    message: "Either problemId or leetcodeSlug is required.",
  });

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = dsaSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid DSA submission payload." },
      { status: 400 }
    );
  }

  const windowInfo = getChallengeWindow();

  if (parsed.data.source === "TEST_SIMULATED" && !windowInfo.isTestMode) {
    return NextResponse.json(
      {
        error:
          "Simulated DSA completion is only allowed during pre-launch Test Mode. Use the Chrome extension once the challenge starts.",
      },
      { status: 403 }
    );
  }

  try {
    const problem = parsed.data.problemId
      ? await prisma.dsaProblem.findUnique({
          where: { id: parsed.data.problemId },
          include: { day: { select: { dayNumber: true } } },
        })
      : await prisma.dsaProblem.findFirst({
          where: {
            leetcodeSlug: parsed.data.leetcodeSlug,
            day: { dayNumber: windowInfo.activeDay },
          },
          include: { day: { select: { dayNumber: true } } },
        });

    if (!problem) {
      return NextResponse.json(
        { error: "DSA problem not found for today's active day." },
        { status: 404 }
      );
    }

    const access = checkDayAccess(problem.day.dayNumber, windowInfo);
    if (!access.allowed) {
      return NextResponse.json(
        {
          error: `Day ${problem.day.dayNumber} is locked. Only Day ${access.activeDay} accepts submissions today.`,
        },
        { status: 403 }
      );
    }

    const existing = await prisma.dsaSubmission.findUnique({
      where: {
        userId_problemId: {
          userId: session.user.id,
          problemId: problem.id,
        },
      },
    });

    const isAccepted =
      parsed.data.status === "ACCEPTED" || existing?.status === "ACCEPTED";
    const pointsAwarded = isAccepted ? getDifficultyPoints(problem.difficulty) : 0;

    const submission = await prisma.dsaSubmission.upsert({
      where: {
        userId_problemId: {
          userId: session.user.id,
          problemId: problem.id,
        },
      },
      update: {
        status: isAccepted ? "ACCEPTED" : parsed.data.status,
        pointsAwarded,
        leetcodeSubmissionId:
          parsed.data.leetcodeSubmissionId ?? existing?.leetcodeSubmissionId,
        language: parsed.data.language ?? existing?.language,
        runtimeMs: parsed.data.runtimeMs ?? existing?.runtimeMs,
        source: parsed.data.source,
        submittedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        problemId: problem.id,
        status: parsed.data.status,
        pointsAwarded,
        leetcodeSubmissionId: parsed.data.leetcodeSubmissionId,
        language: parsed.data.language,
        runtimeMs: parsed.data.runtimeMs,
        source: parsed.data.source,
      },
    });

    // Only advance streak & bonus when the submission is ACCEPTED
    const stats = await syncUserPointsAndStreak(
      session.user.id,
      windowInfo.activeDay,
      { qualifyingActivity: parsed.data.status === "ACCEPTED" }
    );

    return NextResponse.json({ submission, stats });
  } catch (error) {
    console.error("[POST /api/submissions/dsa]", error);
    return NextResponse.json(
      {
        error:
          "Database is not synced yet. Push Prisma schema and seed the 45-day curriculum first.",
      },
      { status: 500 }
    );
  }
}
