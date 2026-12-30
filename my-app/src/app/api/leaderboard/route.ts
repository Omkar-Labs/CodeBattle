import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth-session";
import { getLeaderboardData } from "@/lib/challenge-data";

export async function GET() {
  const session = await getServerSession();
  const data = await getLeaderboardData(session?.user.id);
  return NextResponse.json(data);
}
