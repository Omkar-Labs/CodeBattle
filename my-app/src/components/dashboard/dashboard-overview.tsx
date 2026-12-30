"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Code2,
  Flame,
  Lock,
  Sparkles,
  Trophy,
  Unlock,
} from "lucide-react";
import type {
  DailyChallengePayload,
  LeaderboardEntry,
  UserArenaStats,
} from "@/lib/challenge-data";
import { DsaProblemList } from "@/components/arena/dsa-problem-list";

function formatCountdown(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function DashboardOverview({
  userName,
  userUsername,
  initialData,
  topLeaderboard,
}: {
  userName: string;
  userUsername?: string | null;
  initialData: DailyChallengePayload;
  topLeaderboard: LeaderboardEntry[];
}) {
  const [stats, setStats] = useState<UserArenaStats>(initialData.stats);
  const [rolloverSeconds, setRolloverSeconds] = useState(
    initialData.window.secondsUntilNextRollover
  );
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRolloverSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { day, window: win } = initialData;
  const coreAnswered = day.coreQuestions.filter((q) => q.submission).length;
  const dsaSolved = day.dsaProblems.filter(
    (p) => p.submission?.status === "ACCEPTED"
  ).length;

  function handleLockedDayClick(dayNum: number) {
    if (dayNum < win.activeDay) {
      setLockedNotice(
        `Day ${dayNum} is closed. Past topics cannot be accessed — only today's Day ${win.activeDay} is open.`
      );
    } else {
      setLockedNotice(
        `Day ${dayNum} is locked until its scheduled date. Only today's Day ${win.activeDay} is open.`
      );
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-8 px-6 py-10 lg:px-10">
      {/* Header & User Identity */}
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-primary/35 bg-primary/10 px-3 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
              DAY {String(day.dayNumber).padStart(2, "0")} / 45
            </span>
            {win.isTestMode ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                <Sparkles className="size-3" aria-hidden="true" />
                Test Mode · Challenge starts {win.startDateIso}
              </span>
            ) : (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                Challenge Live
              </span>
            )}
          </div>

          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-zinc-400">
            {userUsername ? `@${userUsername} · ` : ""}
            Today&apos;s unlocked topic:{" "}
            <span className="font-medium text-zinc-200">{day.title}</span>
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#111117] px-4 py-2.5 text-left sm:text-right">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Next Day Rollover (IST)
          </p>
          <p className="font-mono text-lg font-semibold text-white tabular-nums">
            {formatCountdown(rolloverSeconds)}
          </p>
        </div>
      </div>

      {/* Points & Streak Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#111117] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Total Arena Points
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-white tabular-nums">
            {stats.totalPoints}{" "}
            <span className="text-lg font-semibold text-zinc-500">pts</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            DSA ({stats.dsaPoints}) + AI ({stats.corePoints + stats.aiRankBonus}) +
            Streak ({stats.streakBonusPoints})
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#111117] p-5">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Daily Streak
            </p>
            <Flame className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-4xl font-extrabold text-white tabular-nums">
            {stats.currentStreak}{" "}
            <span className="text-lg font-semibold text-zinc-500">days</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Best: {stats.longestStreak}d · Bonus: streak × 5 pts (0 if missed)
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#111117] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Core Theory Q&amp;A
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-white tabular-nums">
            {coreAnswered}
            <span className="text-lg font-semibold text-zinc-500"> / 3</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Evaluated by Amazon Bedrock
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#111117] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Today&apos;s DSA Solved
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-white tabular-nums">
            {dsaSolved}
            <span className="text-lg font-semibold text-zinc-500"> / 3</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Synced from LeetCode submissions
          </p>
        </div>
      </div>

      {/* Primary Navigation: Links to the 2 Pages (Core Theory + Q&A Arena, and Leaderboard) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Link
          href="/dashboard/arena"
          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-[#171214] via-[#111117] to-[#111117] p-6 transition-all hover:-translate-y-0.5 hover:border-primary/60"
        >
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/15 px-3 py-1 font-mono text-xs font-semibold text-primary">
                <BookOpenCheck className="size-3.5" aria-hidden="true" />
                Today&apos;s Arena Workspace
              </span>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {coreAnswered}/3 Core · {dsaSolved}/3 DSA
              </span>
            </div>

            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-white">
              Core Theory, Q&amp;A &amp; DSA Split View
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Read <span className="text-zinc-200">{day.title}</span> on the
              left, scroll down for today&apos;s 3 DSA problems, and submit your
              3 Core Theory answers in the copy-protected Q&amp;A panel on the
              right.
            </p>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 font-sans text-sm font-semibold text-primary">
            <span>Open Day {String(day.dayNumber).padStart(2, "0")} Arena</span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </Link>

        <Link
          href="/dashboard/leaderboard"
          className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#111117] p-6 transition-all hover:-translate-y-0.5 hover:border-white/20"
        >
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-xs font-semibold text-zinc-200">
                <Trophy className="size-3.5 text-amber-400" aria-hidden="true" />
                45-Day Leaderboard
              </span>
              <span className="font-mono text-xs text-zinc-500">
                DSA + Bedrock + Streak
              </span>
            </div>

            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-white">
              Standings &amp; Streak Rankings
            </h2>

            <div className="mt-4 space-y-2">
              {topLeaderboard.slice(0, 3).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-black/25 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-zinc-400 tabular-nums">
                      #{entry.rank}
                    </span>
                    <span className="font-medium text-zinc-200">
                      {entry.username ? `@${entry.username}` : entry.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="text-primary">{entry.currentStreak}d</span>
                    <span className="font-semibold text-white">
                      {entry.totalPoints} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 font-sans text-sm font-semibold text-zinc-200 group-hover:text-white">
            <span>View Full Leaderboard</span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </div>
        </Link>
      </div>

      {/* Today's 3 DSA Questions directly on the Dashboard */}
      <section className="rounded-xl border border-white/[0.08] bg-[#0e0e14] p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Today&apos;s DSA Problems (Day {String(day.dayNumber).padStart(2, "0")})
            </h2>
          </div>
          <Link
            href="/dashboard/arena#daily-dsa-problems"
            className="font-mono text-xs text-zinc-400 hover:text-white"
          >
            Also available inside Arena →
          </Link>
        </div>

        <DsaProblemList
          problems={day.dsaProblems}
          isTestMode={win.isTestMode}
          usingLocalFallback={initialData.usingLocalFallback}
          onStatsUpdated={setStats}
        />
      </section>

      {/* 45-Day Strict Access Timeline */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111117] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              45-Day Challenge Lock Schedule
            </h2>
            <p className="text-xs text-zinc-400">
              Strict daily access: only the present day is unlocked. Yesterday
              and tomorrow remain locked.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            Unlocked: Day {String(win.activeDay).padStart(2, "0")}
          </span>
        </div>

        {lockedNotice && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
          >
            <Lock className="size-3.5 shrink-0 text-amber-400" />
            <span>{lockedNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-5 gap-2 sm:grid-cols-9 md:grid-cols-15">
          {Array.from({ length: 45 }, (_, idx) => {
            const d = idx + 1;
            const isToday = d === win.activeDay;

            if (isToday) {
              return (
                <Link
                  key={d}
                  href="/dashboard/arena"
                  className="flex flex-col items-center justify-center rounded-lg border border-primary bg-primary/15 py-2.5 font-mono text-xs font-semibold text-white shadow-[0_0_20px_-6px_rgba(255,90,31,0.7)] transition-transform hover:scale-105"
                >
                  <Unlock className="mb-1 size-3 text-primary" />
                  <span className="tabular-nums">D{String(d).padStart(2, "0")}</span>
                </Link>
              );
            }

            return (
              <button
                key={d}
                type="button"
                onClick={() => handleLockedDayClick(d)}
                className="flex flex-col items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] py-2.5 font-mono text-xs text-zinc-600 transition-colors hover:border-white/[0.14] hover:text-zinc-400"
              >
                <Lock className="mb-1 size-3 opacity-70" />
                <span className="tabular-nums">D{String(d).padStart(2, "0")}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
