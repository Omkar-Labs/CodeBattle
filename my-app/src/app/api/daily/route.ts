import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth-session";
import { checkDayAccess, getChallengeWindow } from "@/lib/challenge-schedule";
import { getDailyChallengeForUser } from "@/lib/challenge-data";

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const windowInfo = getChallengeWindow();
  const { searchParams } = new URL(request.url);
  const requestedDayParam = searchParams.get("day");

  // Strictly enforce present-day-only access if a specific day was requested
  if (requestedDayParam !== null) {
    const requestedDay = Number(requestedDayParam);
    const access = checkDayAccess(requestedDay, windowInfo);
    if (!access.allowed) {
      const msg =
        access.reason === "past"
          ? `Day ${requestedDay} is closed. Past days cannot be accessed — only Day ${access.activeDay} is open today.`
          : access.reason === "future"
            ? `Day ${requestedDay} is locked until its scheduled date. Only Day ${access.activeDay} is open today.`
            : "Invalid challenge day requested.";
      return NextResponse.json(
        { error: msg, activeDay: access.activeDay, reason: access.reason },
        { status: 403 }
      );
    }
  }

  const data = await getDailyChallengeForUser(session.user.id);
  if (!data) {
    return NextResponse.json(
      { error: "Daily curriculum is not available yet." },
      { status: 404 }
    );
  }

  return NextResponse.json(data);
}
