import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerSession } from "@/lib/auth-session";
import {
  getDailyChallengeForUser,
  getLeaderboardData,
} from "@/lib/challenge-data";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

async function DashboardContent() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const [dailyData, leaderboard] = await Promise.all([
    getDailyChallengeForUser(session.user.id),
    getLeaderboardData(session.user.id),
  ]);

  if (!dailyData) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-white">
          Curriculum Not Found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Run the database seed script to load all 45 days of the challenge.
        </p>
      </div>
    );
  }

  return (
    <DashboardOverview
      userName={session.user.name}
      userUsername={session.user.username}
      initialData={dailyData}
      topLeaderboard={leaderboard.entries}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-6 px-6 py-10 lg:px-10">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
