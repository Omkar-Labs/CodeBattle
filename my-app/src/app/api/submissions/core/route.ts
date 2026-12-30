import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth-session";
import { checkDayAccess, getChallengeWindow } from "@/lib/challenge-schedule";
import { evaluateCoreAnswer } from "@/lib/bedrock-evaluator";
import { syncUserPointsAndStreak } from "@/lib/scoring";

const coreSubmissionSchema = z.object({
  questionId: z.string().min(1),
  answer: z
    .string()
    .trim()
    .min(15, "Write at least 15 characters explaining your reasoning.")
    .max(4000, "Answer is too long (max 4000 characters)."),
});

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = coreSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.flatten().fieldErrors.answer?.[0] ??
          "Invalid submission payload.",
      },
      { status: 400 }
    );
  }

  const windowInfo = getChallengeWindow();

  try {
    const question = await prisma.coreQuestion.findUnique({
      where: { id: parsed.data.questionId },
      include: { day: { select: { dayNumber: true } } },
    });

    if (!question) {
      return NextResponse.json(
        { error: "Core question not found." },
        { status: 404 }
      );
    }

    // Strict day-lock check: only today's active day may be submitted
    const access = checkDayAccess(question.day.dayNumber, windowInfo);
    if (!access.allowed) {
      return NextResponse.json(
        {
          error: `Day ${question.day.dayNumber} is locked. Only Day ${access.activeDay} accepts submissions today.`,
        },
        { status: 403 }
      );
    }

    const evaluation = await evaluateCoreAnswer({
      questionPrompt: question.prompt,
      keywords: question.keywords,
      userAnswer: parsed.data.answer,
      maxPoints: question.maxPoints,
    });

    const existing = await prisma.coreSubmission.findUnique({
      where: {
        userId_questionId: {
          userId: session.user.id,
          questionId: question.id,
        },
      },
      select: { score: true },
    });

    // Preserve best score if the user refines their answer
    const finalScore = Math.max(existing?.score ?? 0, evaluation.pointsAwarded);

    const submission = await prisma.coreSubmission.upsert({
      where: {
        userId_questionId: {
          userId: session.user.id,
          questionId: question.id,
        },
      },
      update: {
        answer: parsed.data.answer,
        score: finalScore,
        llmScore: evaluation.llmScore,
        matchedKeywords: evaluation.matchedKeywords,
        missingKeywords: evaluation.missingKeywords,
        feedback: evaluation.feedback,
        evaluationSource: evaluation.evaluationSource,
        evaluatedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        questionId: question.id,
        answer: parsed.data.answer,
        score: finalScore,
        llmScore: evaluation.llmScore,
        matchedKeywords: evaluation.matchedKeywords,
        missingKeywords: evaluation.missingKeywords,
        feedback: evaluation.feedback,
        evaluationSource: evaluation.evaluationSource,
      },
    });

    const stats = await syncUserPointsAndStreak(
      session.user.id,
      windowInfo.activeDay
    );

    return NextResponse.json({ submission, stats });
  } catch (error) {
    console.error("[POST /api/submissions/core]", error);
    return NextResponse.json(
      {
        error:
          "Database is not synced yet. Push Prisma schema and seed the 45-day curriculum first.",
      },
      { status: 500 }
    );
  }
}
