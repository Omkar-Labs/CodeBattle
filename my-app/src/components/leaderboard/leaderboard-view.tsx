import Link from "next/link";
import { ArrowLeft, Crown, Flame, Info, Medal, Trophy } from "lucide-react";
import type { LeaderboardEntry } from "@/lib/challenge-data";

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex size-7 items-center justify-center rounded-full bg-amber-400/15 text-amber-300">
        <Crown className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex size-7 items-center justify-center rounded-full bg-zinc-300/15 text-zinc-200">
        <Medal className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex size-7 items-center justify-center rounded-full bg-orange-500/15 text-orange-300">
        <Medal className="size-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="inline-flex size-7 items-center justify-center font-mono text-xs font-semibold text-zinc-400 tabular-nums">
      #{rank}
    </span>
  );
}

export function LeaderboardView({
  entries,
  usingTestFallback,
  startDateIso,
  isTestMode,
}: {
  entries: LeaderboardEntry[];
  usingTestFallback: boolean;
  startDateIso: string;
  isTestMode: boolean;
}) {
  const hasTestBots = entries.some((e) => e.isSeededBot);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <div className="mb-8 flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 hover:border-white/20 hover:text-white"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Dashboard
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-0.5 font-mono text-xs font-semibold text-primary">
              <Trophy className="size-3.5" aria-hidden="true" />
              45-Day Standings
            </span>
          </div>

          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
            Challenge Leaderboard
          </h1>
          <p className="text-sm text-zinc-400">
            Ranked by DSA problem difficulty points, Amazon Bedrock core theory
            scores, and daily streak bonuses.
          </p>
        </div>

        <Link
          href="/dashboard/arena"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 font-sans text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#ff6d38]"
        >
          Earn Points Today
        </Link>
      </div>

      {(isTestMode || usingTestFallback || hasTestBots) && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-3 text-xs text-amber-200">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-400" />
          <p className="leading-relaxed">
            <span className="font-semibold text-amber-300">
              Preview / Test Leaderboard:
            </span>{" "}
            The official challenge kicks off on {startDateIso}. Seeded test
            competitors are shown alongside real accounts while setting up the
            leaderboard.
          </p>
        </div>
      )}

      {/* Points Formula Legend */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-white/[0.07] bg-[#111117] px-4 py-3 text-xs">
          <span className="font-mono text-zinc-500">DSA DIFFICULTY</span>
          <p className="mt-1 font-medium text-zinc-200">
            Easy +30 · Medium +60 · Hard +100 pts
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.07] bg-[#111117] px-4 py-3 text-xs">
          <span className="font-mono text-zinc-500">CORE THEORY (BEDROCK)</span>
          <p className="mt-1 font-medium text-zinc-200">
            Up to +40 pts × 3 questions/day (7 keywords)
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.07] bg-[#111117] px-4 py-3 text-xs">
          <span className="font-mono text-zinc-500">STREAK BONUS</span>
          <p className="mt-1 font-medium text-zinc-200">
            +15 pts per consecutive active day
          </p>
        </div>
      </div>

      {/* Standings Table */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111117]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Competitor</th>
                <th className="px-4 py-3.5 text-right">Streak</th>
                <th className="px-4 py-3.5 text-right">DSA</th>
                <th className="px-4 py-3.5 text-right">Core LLM</th>
                <th className="px-4 py-3.5 text-right">Streak Bonus</th>
                <th className="px-4 py-3.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className={`transition-colors ${
                    entry.isCurrentUser
                      ? "bg-primary/10"
                      : "hover:bg-white/[0.02]"
                  }`}
                >
                  <td className="px-4 py-3.5">
                    <RankBadge rank={entry.rank} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div>
                        <p className="font-medium text-white">
                          {entry.name}
                          {entry.isCurrentUser && (
                            <span className="ml-2 rounded bg-primary/20 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                              YOU
                            </span>
                          )}
                          {entry.isSeededBot && (
                            <span className="ml-2 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                              TEST
                            </span>
                          )}
                        </p>
                        {entry.username && (
                          <p className="font-mono text-xs text-zinc-500">
                            @{entry.username}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1 text-primary">
                      <Flame className="size-3.5" aria-hidden="true" />
                      {entry.currentStreak}d
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-zinc-300 tabular-nums">
                    {entry.dsaPoints}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-zinc-300 tabular-nums">
                    {entry.corePoints}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-zinc-400 tabular-nums">
                    +{entry.streakBonusPoints}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-base font-bold text-white tabular-nums">
                    {entry.totalPoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
