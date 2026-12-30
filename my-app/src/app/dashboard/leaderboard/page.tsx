import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerSession } from "@/lib/auth-session";
import { getLeaderboard } from "@/lib/leaderboard-redis";
import { LeaderboardView } from "@/components/leaderboard/leaderboard-view";

async function LeaderboardContent() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?callbackUrl=/dashboard/leaderboard");
  }

  const initialData = await getLeaderboard({
    scope: "global",
    sort: "total",
    includeBots: true,
    page: 1,
    pageSize: 10,
    currentUserId: session.user.id,
  });

  return <LeaderboardView initialData={initialData} />;
}

export default function LeaderboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1280px] space-y-6 px-6 py-10 lg:px-10">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
          </div>
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <LeaderboardContent />
    </Suspense>
  );
}
