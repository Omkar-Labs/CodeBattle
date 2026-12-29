import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth-session";

const createChallengeSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(5000),
  type: z.enum(["DSA", "CONCEPT", "SYSTEM_DESIGN"]).default("DSA"),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("EASY"),
  points: z.number().int().min(10).max(2000).default(100),
});

function toSlug(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

// GET /api/challenges — basic list endpoint (public)
export async function GET() {
  try {
    const challenges = await prisma.challenge.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        type: true,
        difficulty: true,
        points: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ challenges });
  } catch (error) {
    console.error("[GET /api/challenges]", error);
    return NextResponse.json(
      { error: "Database error while fetching challenges" },
      { status: 500 }
    );
  }
}

// POST /api/challenges — basic protected create endpoint
export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createChallengeSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    // TODO: Add role checks (e.g., only admins/moderators can publish official challenges)
    const challenge = await prisma.challenge.create({
      data: {
        ...parsed.data,
        slug: toSlug(parsed.data.title),
        createdById: session.user.id,
      },
    });

    return NextResponse.json({ challenge }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/challenges]", error);
    return NextResponse.json(
      { error: "Database error while creating challenge" },
      { status: 500 }
    );
  }
}
