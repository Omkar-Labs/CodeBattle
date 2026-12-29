import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerSession } from "@/lib/auth-session";
import { ChallengesPanel } from "@/components/dashboard/challenges-panel";

async function DashboardContent() {
  const session = await getServerSession();

  if (!session) {
    redirect("/login?callbackUrl=/dashboard");
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Arena Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Signed in as{" "}
            <span className="font-medium text-foreground">
              {session.user.name}
            </span>
            {session.user.username ? ` (@${session.user.username})` : ""} ·{" "}
            {session.user.email}
          </p>
        </div>

        <Badge variant="secondary">Starter Setup</Badge>
      </div>

      <ChallengesPanel />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
          <Skeleton className="h-12 w-72 rounded-lg" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-xl lg:col-span-2" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
