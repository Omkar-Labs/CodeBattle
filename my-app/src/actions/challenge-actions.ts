"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth-session";

const submitChallengeSchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().optional(),
  answer: z.string().optional(),
});

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Basic Server Action boilerplate for submitting a challenge attempt.
 *
 * Flow:
 * 1. Always verify auth inside the Server Action (never rely on proxy.ts alone).
 * 2. Validate input with Zod.
 * 3. Persist with Prisma.
 * 4. Revalidate affected pages.
 */
export async function submitChallengeAction(
  input: z.infer<typeof submitChallengeSchema>
): Promise<ActionResult<{ submissionId: string }>> {
  const session = await getServerSession();
  if (!session) {
    return { ok: false, error: "Please sign in before submitting." };
  }

  const parsed = submitChallengeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid submission payload." };
  }

  try {
    // TODO: Run actual DSA test-case evaluation or concept grading before setting status/score
    const submission = await prisma.submission.create({
      data: {
        userId: session.user.id,
        challengeId: parsed.data.challengeId,
        code: parsed.data.code,
        answer: parsed.data.answer,
        status: "PENDING",
        score: 0,
      },
    });

    revalidatePath("/dashboard");
    return { ok: true, data: { submissionId: submission.id } };
  } catch (error) {
    console.error("[submitChallengeAction]", error);
    return { ok: false, error: "Could not save submission." };
  }
}

/**
 * Basic Server Action to fetch the signed-in user's recent submissions.
 */
export async function getMySubmissionsAction() {
  const session = await getServerSession();
  if (!session) {
    return { ok: false as const, error: "Unauthorized" };
  }

  const submissions = await prisma.submission.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: {
      challenge: {
        select: { title: true, slug: true, type: true, difficulty: true },
      },
    },
  });

  return { ok: true as const, data: submissions };
}
