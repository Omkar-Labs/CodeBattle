"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDown,
  BookOpen,
  Code2,
  Flame,
  Lock,
  Trophy,
} from "lucide-react";
import type {
  DailyChallengePayload,
  UserArenaStats,
} from "@/lib/challenge-data";
import { CoreQuestionsPanel } from "@/components/arena/core-questions-panel";
import { DsaProblemList } from "@/components/arena/dsa-problem-list";

function formatRollover(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function ArenaWorkspace({
  initialData,
}: {
  initialData: DailyChallengePayload;
}) {
  const [stats, setStats] = useState<UserArenaStats>(initialData.stats);
  const [rolloverSeconds, setRolloverSeconds] = useState(
    initialData.window.secondsUntilNextRollover
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setRolloverSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { day, window: win } = initialData;

  return (
    <div className="mx-auto w-full max-w-[1360px] px-6 py-8 lg:px-10">
      {/* Top Arena Status Strip */}
      <div className="mb-8 flex flex-col gap-4 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Dashboard
            </Link>

            <span className="rounded-full border border-primary/35 bg-primary/10 px-3 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
              DAY {String(day.dayNumber).padStart(2, "0")} / 45
            </span>

            <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-0.5 font-mono text-[11px] text-zinc-300">
              {day.phase}
            </span>

            {win.isTestMode && (
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                Test Mode · Challenge starts {win.startDateIso}
              </span>
            )}
          </div>

          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
            {day.title}
          </h1>
        </div>

        {/* Live Streak, Points & Day-Lock Telemetry */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111117] px-3.5 py-2">
            <Flame className="size-4 text-primary" aria-hidden="true" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Streak
              </p>
              <p className="font-mono text-sm font-semibold text-white tabular-nums">
                {stats.currentStreak}d
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111117] px-3.5 py-2">
            <Trophy className="size-4 text-emerald-400" aria-hidden="true" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Total Points
              </p>
              <p className="font-mono text-sm font-semibold text-white tabular-nums">
                {stats.totalPoints} pts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111117] px-3.5 py-2">
            <Lock className="size-4 text-zinc-400" aria-hidden="true" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Day Window
              </p>
              <p className="font-mono text-sm font-semibold text-zinc-200 tabular-nums">
                {formatRollover(rolloverSeconds)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Split Workspace: Left = Theory + Scroll to DSA Problems | Right = Core Q&A (Copy/Paste Blocked) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Theory Concept + DSA Problems after scrolling */}
        <div className="space-y-8 lg:col-span-7">
          {/* Theory Section */}
          <article className="rounded-xl border border-white/[0.08] bg-[#111117] p-6 sm:p-8">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-primary" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  In-Depth Theory Concept
                </span>
              </div>
              <a
                href="#daily-dsa-problems"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400 transition-colors hover:text-white"
              >
                <span>Jump to DSA</span>
                <ArrowDown className="size-3" aria-hidden="true" />
              </a>
            </div>

            <div className="space-y-4 text-[15.5px] leading-[1.8] text-zinc-200">
              {day.theoryContent.split(/(?<=\.)\s+(?=[A-Z0-9])/).reduce<string[][]>(
                (chunks, sentence, idx) => {
                  const groupIndex = Math.floor(idx / 2);
                  if (!chunks[groupIndex]) chunks[groupIndex] = [];
                  chunks[groupIndex].push(sentence);
                  return chunks;
                },
                []
              ).map((group, idx) => (
                <p key={idx} className="text-pretty">
                  {group.join(" ")}
                </p>
              ))}
            </div>
          </article>

          {/* DSA Questions Section (appears below theory as you scroll) */}
          <section
            id="daily-dsa-problems"
            className="scroll-mt-24 rounded-xl border border-white/[0.08] bg-[#0e0e14] p-6"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="size-4 text-primary" aria-hidden="true" />
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                  Today&apos;s 3 DSA Problems
                </h2>
              </div>
              <span className="font-mono text-xs text-zinc-400">
                Redirects to LeetCode · Tracked by Extension
              </span>
            </div>

            <DsaProblemList
              problems={day.dsaProblems}
              isTestMode={win.isTestMode}
              usingLocalFallback={initialData.usingLocalFallback}
              onStatsUpdated={setStats}
            />
          </section>
        </div>

        {/* RIGHT COLUMN: 3 Core Questions & Answer Blocks (sticky on desktop) */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <CoreQuestionsPanel
            questions={day.coreQuestions}
            usingLocalFallback={initialData.usingLocalFallback}
            onStatsUpdated={setStats}
          />
        </aside>
      </div>
    </div>
  );
}
