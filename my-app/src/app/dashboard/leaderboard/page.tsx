import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerSession } from "@/lib/auth-session";
import { getChallengeWindow } from "@/lib/challenge-schedule";
import { getLeaderboardData } from "@/lib/challenge-data";
import { LeaderboardView } from "@/components/leaderboard/leaderboard-view";

async function LeaderboardContent() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?callbackUrl=/dashboard/leaderboard");
  }

  const windowInfo = getChallengeWindow();
  const data = await getLeaderboardData(session.user.id);

  return (
    <LeaderboardView
      entries={data.entries}
      usingTestFallback={data.usingTestFallback}
      startDateIso={windowInfo.startDateIso}
      isTestMode={windowInfo.isTestMode}
    />
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1200px] space-y-6 px-6 py-10 lg:px-10">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <LeaderboardContent />
    </Suspense>
  );
}
