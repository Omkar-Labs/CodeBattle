"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Puzzle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  DailyDsaProblemDto,
  UserArenaStats,
} from "@/lib/challenge-data";

const DIFFICULTY_STYLES: Record<
  DailyDsaProblemDto["difficulty"],
  { badge: string; label: string }
> = {
  EASY: {
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    label: "Easy",
  },
  MEDIUM: {
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    label: "Medium",
  },
  HARD: {
    badge: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    label: "Hard",
  },
};

export function DsaProblemList({
  problems: initialProblems,
  isTestMode,
  usingLocalFallback,
  onStatsUpdated,
}: {
  problems: DailyDsaProblemDto[];
  isTestMode: boolean;
  usingLocalFallback: boolean;
  onStatsUpdated?: (stats: UserArenaStats) => void;
}) {
  const router = useRouter();
  const [problems, setProblems] = useState(initialProblems);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSimulateSync(problem: DailyDsaProblemDto) {
    setErrorMsg(null);
    setSimulatingId(problem.id);

    try {
      const res = await fetch("/api/submissions/dsa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId: problem.id,
          leetcodeSlug: problem.leetcodeSlug,
          status: "ACCEPTED",
          language: "TypeScript",
          runtimeMs: 42,
          source: "TEST_SIMULATED",
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(
          data?.error ?? "Could not record DSA submission. Check DB sync."
        );
        return;
      }

      setProblems((prev) =>
        prev.map((p) =>
          p.id === problem.id
            ? {
                ...p,
                submission: {
                  id: data.submission.id,
                  status: data.submission.status,
                  pointsAwarded: data.submission.pointsAwarded,
                  language: data.submission.language,
                  runtimeMs: data.submission.runtimeMs,
                  source: data.submission.source,
                  submittedAt: data.submission.submittedAt,
                },
              }
            : p
        )
      );

      if (data.stats && onStatsUpdated) {
        onStatsUpdated(data.stats);
      }
      router.refresh();
    } catch {
      setErrorMsg("Network error while recording test submission.");
    } finally {
      setSimulatingId(null);
    }
  }

  return (
    <div className="space-y-3">
      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          {errorMsg}
        </p>
      )}

      {problems.map((problem) => {
        const isSolved = problem.submission?.status === "ACCEPTED";
        const diff = DIFFICULTY_STYLES[problem.difficulty];

        return (
          <div
            key={problem.id}
            className={`group rounded-xl border p-4 transition-colors ${
              isSolved
                ? "border-emerald-500/30 bg-emerald-500/[0.04]"
                : "border-white/[0.08] bg-[#111117] hover:border-white/[0.14]"
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-zinc-500">
                    0{problem.order}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${diff.badge}`}
                  >
                    {diff.label}
                  </span>
                  <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-zinc-300 tabular-nums">
                    +{problem.points} pts
                  </span>
                  {isSolved ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-400">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Solved (+{problem.submission?.pointsAwarded} pts)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                      <Clock className="size-3" aria-hidden="true" />
                      Awaiting extension sync
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-white">
                  {problem.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isTestMode && !isSolved && !usingLocalFallback && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={simulatingId === problem.id}
                    onClick={() => handleSimulateSync(problem)}
                    className="h-9 gap-1.5 rounded-md border-white/10 bg-white/[0.03] px-3 font-sans text-xs font-medium text-zinc-300 hover:border-primary/40 hover:bg-primary/10 hover:text-white"
                  >
                    {simulatingId === problem.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5 text-primary" />
                    )}
                    <span>Test Sync</span>
                  </Button>
                )}

                <a
                  href={problem.leetcodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 font-sans text-xs font-semibold text-white shadow-[0_6px_18px_-6px_rgba(255,90,31,0.6)] transition-all hover:bg-[#ff6d38]"
                >
                  <span>Solve on LeetCode</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {!isSolved && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-zinc-500">
                <Puzzle className="size-3 shrink-0" aria-hidden="true" />
                Submit your accepted solution on LeetCode — the Chrome extension
                syncs it automatically.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
