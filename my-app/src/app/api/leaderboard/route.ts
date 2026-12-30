import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth-session";
import { getChallengeWindow } from "@/lib/challenge-schedule";
import {
  getLeaderboard,
  syncLeaderboardToRedis,
  type LeaderboardSort,
} from "@/lib/leaderboard-redis";
import { recomputeAllUsersLeaderboard } from "@/lib/scoring";

const querySchema = z.object({
  scope: z
    .string()
    .trim()
    .min(1)
    .max(48)
    .regex(/^[a-z0-9_-]+$/i)
    .optional(),
  sort: z.enum(["total", "dsa", "ai", "streak"]).optional(),
  search: z.string().trim().max(80).optional(),
  includeBots: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
  page: z.coerce.number().int().min(1).max(500).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

/**
 * GET /api/leaderboard
 * Query params:
 *   - sort: "total" | "dsa" | "ai" | "streak" (default "total")
 *   - scope: "global" | "<challenge-slug>" (default "global")
 *   - search: filter by name or @username
 *   - includeBots: "true" | "false" (default "true")
 *   - page: page number (default 1)
 *   - pageSize: rows per page (default 20, max 100)
 */
export async function GET(request: Request) {
  const session = await getServerSession();
  const { searchParams } = new URL(request.url);

  const parsed = querySchema.safeParse({
    scope: searchParams.get("scope") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    includeBots: searchParams.get("includeBots") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid leaderboard query parameters." },
      { status: 400 }
    );
  }

  const data = await getLeaderboard({
    scope: parsed.data.scope ?? "global",
    sort: (parsed.data.sort ?? "total") as LeaderboardSort,
    search: parsed.data.search ?? "",
    includeBots: parsed.data.includeBots,
    page: parsed.data.page ?? 1,
    pageSize: parsed.data.pageSize ?? 10,
    currentUserId: session?.user.id,
  });

  return NextResponse.json(data);
}

/**
 * POST /api/leaderboard
 * Re-ranks all Core Theory questions, refreshes streak decay, and re-hydrates
 * Redis Sorted Sets from PostgreSQL.
 */
export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    scope?: string;
    recomputeAll?: boolean;
  } | null;

  const scope = body?.scope?.trim() || "global";
  const windowInfo = getChallengeWindow();

  try {
    let recomputed = null;
    if (body?.recomputeAll) {
      recomputed = await recomputeAllUsersLeaderboard(
        windowInfo.activeDay,
        scope
      );
    }

    const syncResult = await syncLeaderboardToRedis(scope, windowInfo.activeDay);
    const data = await getLeaderboard({
      scope,
      currentUserId: session.user.id,
      page: 1,
      pageSize: 10,
      includeBots: true,
    });

    return NextResponse.json({
      ok: true,
      recomputed,
      redisSynced: syncResult.synced,
      redisUserCount: syncResult.count,
      leaderboard: data,
    });
  } catch (err) {
    console.error("[POST /api/leaderboard]", err);
    return NextResponse.json(
      { error: "Failed to sync leaderboard with Redis." },
      { status: 500 }
    );
  }
}
