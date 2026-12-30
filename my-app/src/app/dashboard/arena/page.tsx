import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerSession } from "@/lib/auth-session";
import { checkDayAccess, getChallengeWindow } from "@/lib/challenge-schedule";
import { getDailyChallengeForUser } from "@/lib/challenge-data";
import { ArenaWorkspace } from "@/components/arena/arena-workspace";

async function ArenaContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ day?: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?callbackUrl=/dashboard/arena");
  }

  const searchParams = await searchParamsPromise;
  const windowInfo = getChallengeWindow();

  if (searchParams.day !== undefined) {
    const requestedDay = Number(searchParams.day);
    const access = checkDayAccess(requestedDay, windowInfo);
    if (!access.allowed) {
      return (
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
          <div className="mb-4 inline-flex size-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <Lock className="size-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white">
            Day {searchParams.day} is Locked
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            {access.reason === "past"
              ? `Past challenge days are closed. You can only access today's active topic (Day ${access.activeDay}).`
              : access.reason === "future"
                ? `Future challenge days unlock automatically at 00:00 IST on their scheduled day. Only Day ${access.activeDay} is open right now.`
                : `Invalid day requested. Only Day ${access.activeDay} is open today.`}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Link
              href="/dashboard/arena"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 font-sans text-sm font-semibold text-white hover:bg-[#ff6d38]"
            >
              Go to Today (Day {String(access.activeDay).padStart(2, "0")})
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-4 font-sans text-sm font-medium text-zinc-200 hover:bg-white/[0.08]"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Dashboard
            </Link>
          </div>
        </div>
      );
    }
  }

  const dailyData = await getDailyChallengeForUser(session.user.id);
  if (!dailyData) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-white">
          Daily Topic Unavailable
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Please seed the 45-day curriculum database first.
        </p>
      </div>
    );
  }

  return <ArenaWorkspace initialData={dailyData} />;
}

export default function ArenaPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1360px] space-y-6 px-6 py-10 lg:px-10">
          <Skeleton className="h-24 w-full rounded-xl" />
          <div className="grid gap-8 lg:grid-cols-12">
            <Skeleton className="h-[520px] rounded-xl lg:col-span-7" />
            <Skeleton className="h-[520px] rounded-xl lg:col-span-5" />
          </div>
        </div>
      }
    >
      <ArenaContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
