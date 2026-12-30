"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Crown,
  Database,
  Flame,
  Info,
  Medal,
  Search,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useLeaderboard,
  useMyLeaderboardBreakdown,
} from "@/hooks/use-leaderboard";
import type {
  LeaderboardEntry,
  LeaderboardResponse,
  LeaderboardSort,
} from "@/lib/leaderboard-redis";

const SORT_TABS: Array<{
  id: LeaderboardSort;
  label: string;
  icon: typeof Trophy;
}> = [
  { id: "total", label: "Overall", icon: Trophy },
  { id: "dsa", label: "DSA Points", icon: Code2 },
  { id: "ai", label: "AI Theory", icon: Bot },
  { id: "streak", label: "Streak", icon: Flame },
];

const CHALLENGE_SCOPES = [
  { id: "global", label: "Global (All Tracks)" },
  { id: "45-day-dsa-mastery", label: "45-Day DSA Mastery" },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex size-8 items-center justify-center rounded-full border border-amber-400/40 bg-amber-400/15 text-amber-300 shadow-[0_0_16px_-4px_rgba(251,191,36,0.5)]">
        <Crown className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex size-8 items-center justify-center rounded-full border border-zinc-300/30 bg-zinc-300/10 text-zinc-200">
        <Medal className="size-4" aria-hidden="true" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex size-8 items-center justify-center rounded-full border border-orange-500/35 bg-orange-500/15 text-orange-300">
        <Medal className="size-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="inline-flex size-8 items-center justify-center font-mono text-xs font-semibold text-zinc-400 tabular-nums">
      #{rank}
    </span>
  );
}

function ScoreSplitBar({ entry }: { entry: LeaderboardEntry }) {
  const total = Math.max(1, entry.totalPoints);
  const dsaPct = Math.round((entry.dsaPoints / total) * 100);
  const aiPct = Math.round((entry.aiScoreTotal / total) * 100);
  const streakPct = Math.max(0, 100 - dsaPct - aiPct);

  return (
    <div
      className="flex h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.06]"
      title={`DSA ${dsaPct}% · AI ${aiPct}% · Streak ${streakPct}%`}
    >
      <div
        className="h-full bg-emerald-400"
        style={{ width: `${dsaPct}%` }}
      />
      <div className="h-full bg-sky-400" style={{ width: `${aiPct}%` }} />
      <div className="h-full bg-primary" style={{ width: `${streakPct}%` }} />
    </div>
  );
}

function SourcePill({
  source,
  redisConnected,
}: {
  source: LeaderboardResponse["meta"]["source"];
  redisConnected: boolean;
}) {
  if (source === "REDIS") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
        <Zap className="size-3" aria-hidden="true" />
        Live · Redis Sorted Set
      </span>
    );
  }
  if (source === "POSTGRES") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-sky-300">
        <Database className="size-3" aria-hidden="true" />
        PostgreSQL{redisConnected ? " (Syncing Redis)" : " (Redis Offline)"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-300">
      <Sparkles className="size-3" aria-hidden="true" />
      Preview Standings
    </span>
  );
}

export function LeaderboardView({
  initialData,
}: {
  initialData: LeaderboardResponse;
}) {
  const [scope, setScope] = useState(initialData.meta.scope);
  const [sort, setSort] = useState<LeaderboardSort>(initialData.meta.sort);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [includeBots, setIncludeBots] = useState(true);
  const [page, setPage] = useState(1);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [showFormula, setShowFormula] = useState(false);
  const [showMyRankings, setShowMyRankings] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  const isDefaultQuery =
    scope === initialData.meta.scope &&
    sort === initialData.meta.sort &&
    debouncedSearch === "" &&
    includeBots &&
    page === 1;

  const { data, isError, error } = useLeaderboard(
    {
      scope,
      sort,
      search: debouncedSearch,
      includeBots,
      page,
      pageSize: 10,
    },
    isDefaultQuery ? initialData : undefined
  );

  const myBreakdown = useMyLeaderboardBreakdown(showMyRankings);

  const board = data ?? initialData;
  const { entries, podium, currentUser, pagination, meta } = board;
  const formula = meta.scoringFormula;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 py-10 lg:px-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-5 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Dashboard
            </Link>
            <SourcePill
              source={meta.source}
              redisConnected={meta.redisConnected}
            />
            <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
              Day {String(meta.activeDay).padStart(2, "0")} / 45
            </span>
          </div>

          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl">
            Challenge Leaderboard
          </h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Powered by <span className="font-medium text-zinc-200">Redis Sorted Sets</span>{" "}
            combining difficulty points, fair per-question AI theory rankings,
            and live daily streaks that reset to 0 if a day is missed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowFormula((v) => !v)}
            className="h-10 gap-1.5 rounded-md border-white/10 bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
          >
            <Calculator className="size-3.5 text-primary" aria-hidden="true" />
            <span>Scoring Rules</span>
            {showFormula ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </Button>

          <Link
            href="/dashboard/arena"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 font-sans text-xs font-semibold uppercase tracking-wider text-white shadow-[0_6px_18px_-6px_rgba(255,90,31,0.6)] hover:bg-[#ff6d38]"
          >
            Earn Points Today
          </Link>
        </div>
      </div>

      {/* Preview Notices */}

      {(meta.isTestMode || meta.source === "PREVIEW" || meta.hasTestBots) && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-3 text-xs text-amber-200">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-400" />
          <p className="leading-relaxed">
            <span className="font-semibold text-amber-300">
              {meta.source === "PREVIEW"
                ? "Preview Mode (DB not seeded yet):"
                : "Test Mode Active:"}
            </span>{" "}
            Official challenge starts on {meta.startDateIso}. Seeded test
            competitors are included using the live scoring math — use the{" "}
            <span className="font-medium text-white">Show Test Bots</span>{" "}
            toggle below to hide them anytime.
          </p>
        </div>
      )}

      {/* Expandable Scoring Formula Explainer */}
      {showFormula && (
        <div className="mb-6 rounded-xl border border-white/[0.08] bg-[#111117] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Calculator className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Fair Hybrid Scoring Formula
            </h2>
          </div>

          <div className="mb-4 rounded-lg border border-white/[0.06] bg-black/35 px-4 py-3 font-mono text-xs text-zinc-200">
            totalPoints ={" "}
            <span className="text-emerald-300">dsaPoints</span> +{" "}
            <span className="text-sky-300">corePoints</span> +{" "}
            <span className="text-sky-200">aiRankBonus</span> +{" "}
            <span className="text-primary">streakBonus</span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3.5 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                1. Difficulty Points
              </span>
              <p className="mt-1.5 font-semibold text-white">
                Easy +{formula.easy} · Medium +{formula.medium} · Hard +
                {formula.hard}
              </p>
              <p className="mt-1 leading-relaxed text-zinc-400">
                Credited once per unique accepted problem — re-submitting cannot
                farm duplicate points.
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3.5 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-wider text-sky-400">
                2. AI Quality + Per-Question Rank
              </span>
              <p className="mt-1.5 font-semibold text-white">
                0–{formula.coreMaxPoints} quality + 0–{formula.aiRankBonusMax}{" "}
                rank bonus / Q
              </p>
              <p className="mt-1 leading-relaxed text-zinc-400">
                Each theory question ranks respondents in a Redis Sorted Set.
                Bonus uses{" "}
                <span className="font-mono text-zinc-200">
                  percentile × (score/10) × {formula.aiRankBonusMax}
                </span>{" "}
                so weak answers never farm rank points on quiet questions.
              </p>
            </div>

            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3.5 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
                3. Streak Bonus (Decay Enforced)
              </span>
              <p className="mt-1.5 font-semibold text-white">
                currentStreak × {formula.streakPerDay} pts
              </p>
              <p className="mt-1 leading-relaxed text-zinc-400">
                A 10-day streak adds +50 pts. Miss even one full day and your
                active streak drops to <span className="text-white">0</span> (no
                bonus until rebuilt).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Formula Legend Strip */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-white/[0.07] bg-[#111117] px-4 py-3 text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
            DSA Difficulty
          </span>
          <p className="mt-1 font-medium text-zinc-200 tabular-nums">
            Easy +{formula.easy} · Medium +{formula.medium} · Hard +
            {formula.hard} pts
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.07] bg-[#111117] px-4 py-3 text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sky-400">
            AI Theory Ranking
          </span>
          <p className="mt-1 font-medium text-zinc-200 tabular-nums">
            Up to {formula.coreMaxPoints} quality + {formula.aiRankBonusMax}{" "}
            rank bonus / Q
          </p>
        </div>
        <div className="rounded-lg border border-white/[0.07] bg-[#111117] px-4 py-3 text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
            Streak Bonus
          </span>
          <p className="mt-1 font-medium text-zinc-200 tabular-nums">
            Streak × {formula.streakPerDay} pts (resets to 0 if missed)
          </p>
        </div>
      </div>

      {/* Top 3 Podium */}
      {podium.length > 0 && !debouncedSearch && (
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {podium.map((entry, idx) => {
            const accent =
              idx === 0
                ? "border-amber-400/35 from-amber-500/[0.12] via-[#111117] to-[#111117]"
                : idx === 1
                  ? "border-zinc-300/25 from-zinc-300/[0.08] via-[#111117] to-[#111117]"
                  : "border-orange-500/30 from-orange-500/[0.09] via-[#111117] to-[#111117]";

            return (
              <div
                key={entry.id}
                className={`rounded-xl border bg-gradient-to-br p-5 ${accent}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <RankBadge rank={entry.rank} />
                    <div>
                      <p className="font-semibold text-white">
                        {entry.name}
                        {entry.isCurrentUser && (
                          <span className="ml-2 rounded bg-primary/20 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                            YOU
                          </span>
                        )}
                      </p>
                      <p className="font-mono text-xs text-zinc-400">
                        {entry.username ? `@${entry.username}` : "Competitor"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl font-extrabold leading-none text-white tabular-nums">
                      {entry.totalPoints}
                    </p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      pts
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3 text-xs font-mono tabular-nums">
                  <div>
                    <span className="block text-[10px] text-zinc-500">DSA</span>
                    <span className="text-emerald-300">{entry.dsaPoints}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-zinc-500">
                      AI Score
                    </span>
                    <span className="text-sky-300">{entry.aiScoreTotal}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-zinc-500">
                      Streak
                    </span>
                    <span className="text-primary">
                      {entry.currentStreak}d (+{entry.streakBonusPoints})
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pinned Current User Standing Card */}
      {currentUser && (
        <div className="mb-6 rounded-xl border border-primary/35 bg-primary/[0.07] p-4 sm:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3.5">
              <RankBadge rank={currentUser.rank} />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-primary">
                  Your Standing
                </p>
                <p className="text-base font-semibold text-white">
                  {currentUser.name}{" "}
                  <span className="font-mono text-xs font-normal text-zinc-400">
                    · Rank #{currentUser.rank} of {pagination.totalItems}
                    {currentUser.rank <= 10 ? " (Top 10)" : ""}
                  </span>
                </p>
                {currentUser.streakBroken && (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-amber-300">
                    <AlertTriangle className="size-3" />
                    Streak reset to 0 after missing a day — solve today to start
                    rebuilding!
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <div>
                <span className="block text-[10px] text-zinc-400">DSA</span>
                <span className="text-emerald-300">{currentUser.dsaPoints}</span>
              </div>
              <div>
                <span className="block text-[10px] text-zinc-400">
                  AI Quality
                </span>
                <span className="text-sky-300">{currentUser.corePoints}</span>
              </div>
              <div>
                <span className="block text-[10px] text-zinc-400">
                  AI Rank Bonus
                </span>
                <span className="text-sky-200">+{currentUser.aiRankBonus}</span>
              </div>
              <div>
                <span className="block text-[10px] text-zinc-400">
                  Streak Bonus
                </span>
                <span className="text-primary">
                  +{currentUser.streakBonusPoints} ({currentUser.currentStreak}d)
                </span>
              </div>
              <div className="border-l border-white/10 pl-4">
                <span className="block text-[10px] text-zinc-400">Total</span>
                <span className="text-lg font-bold text-white">
                  {currentUser.totalPoints}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowMyRankings((v) => !v)}
                className="h-8 gap-1 border-white/15 bg-black/30 px-2.5 text-[11px] text-zinc-200 hover:bg-black/50"
              >
                <Bot className="size-3 text-sky-400" />
                <span>My AI Ranks</span>
              </Button>
            </div>
          </div>

          {showMyRankings && (
            <div className="mt-4 border-t border-white/[0.08] pt-4">
              {myBreakdown.isLoading && (
                <p className="text-xs text-zinc-400">
                  Loading per-question AI rankings...
                </p>
              )}
              {!myBreakdown.isLoading &&
                myBreakdown.data &&
                myBreakdown.data.questionRankings.length === 0 && (
                  <p className="text-xs text-zinc-400">
                    No graded theory answers yet. Answer Core Q&amp;A in{" "}
                    <Link
                      href="/dashboard/arena"
                      className="text-primary underline underline-offset-2"
                    >
                      Today&apos;s Arena
                    </Link>{" "}
                    to receive per-question AI ranks.
                  </p>
                )}
              {myBreakdown.data &&
                myBreakdown.data.questionRankings.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {myBreakdown.data.questionRankings.map((q) => (
                      <div
                        key={q.questionId}
                        className="rounded-lg border border-white/[0.07] bg-black/30 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-zinc-400">
                            Day {q.dayNumber} · Q{q.order}
                          </span>
                          <span className="text-sky-300">
                            Rank #{q.aiRank ?? "—"} / {q.totalRespondents}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-zinc-200">
                          {q.prompt}
                        </p>
                        <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums">
                          <span className="text-zinc-400">
                            {q.llmScore}/10 ({q.qualityPoints}/{q.maxPoints} pts)
                          </span>
                          <span className="text-emerald-300">
                            +{q.aiRankPoints} rank pts
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>
      )}

      {/* Controls Bar: Sort Tabs, Scope Selector, Search, Test Bots Toggle */}
      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#111117] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {SORT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = sort === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSort(tab.id);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
                  active
                    ? "bg-primary text-white shadow-[0_4px_14px_-4px_rgba(255,90,31,0.65)]"
                    : "border border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
                }`}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Challenge leaderboard scope"
            value={scope}
            onChange={(e) => {
              setScope(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-white/[0.1] bg-[#0a0a0f] px-2.5 font-mono text-xs text-zinc-200 outline-none focus:border-primary/60"
          >
            {CHALLENGE_SCOPES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-500" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search handle or name..."
              className="h-9 w-48 border-white/[0.1] bg-[#0a0a0f] pl-8 text-xs text-zinc-100 placeholder:text-zinc-600 sm:w-56"
            />
          </div>

          {meta.hasTestBots && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5 text-xs text-zinc-300 select-none">
              <input
                type="checkbox"
                checked={includeBots}
                onChange={(e) => {
                  setIncludeBots(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#ff5a1f]"
              />
              <span>Show Test Bots</span>
            </label>
          )}
        </div>
      </div>

      {isError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {error instanceof Error
            ? error.message
            : "Failed to load leaderboard standings."}
        </div>
      )}

      {/* Standings Table */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111117]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] font-mono text-[10.5px] uppercase tracking-wider text-zinc-400">
                <th className="px-4 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Competitor</th>
                <th className="px-4 py-3.5 text-right">Streak</th>
                <th className="px-4 py-3.5 text-center">E / M / H</th>
                <th className="px-4 py-3.5 text-right">DSA</th>
                <th className="px-4 py-3.5 text-right">AI Theory</th>
                <th className="px-4 py-3.5 text-right">Streak Bonus</th>
                <th className="px-4 py-3.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {entries.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-zinc-400"
                  >
                    No competitors match your current filters.
                  </td>
                </tr>
              )}

              {entries.map((entry) => {
                const isExpanded = expandedUserId === entry.id;

                return (
                  <tr
                    key={entry.id}
                    onClick={() =>
                      setExpandedUserId(isExpanded ? null : entry.id)
                    }
                    className={`cursor-pointer transition-colors ${
                      entry.isCurrentUser
                        ? "bg-primary/10 hover:bg-primary/15"
                        : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <RankBadge rank={entry.rank} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.04] font-mono text-xs font-semibold text-zinc-200">
                          {getInitials(entry.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-1.5 font-medium text-white">
                            <span className="truncate">{entry.name}</span>
                            {entry.isCurrentUser && (
                              <span className="rounded bg-primary/20 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                                YOU
                              </span>
                            )}
                            {entry.isSeededBot && (
                              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                                TEST
                              </span>
                            )}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2">
                            {entry.username && (
                              <p className="font-mono text-xs text-zinc-500">
                                @{entry.username}
                              </p>
                            )}
                            <ScoreSplitBar entry={entry} />
                          </div>
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-white/[0.07] bg-black/35 p-2.5 font-mono text-[11px] sm:grid-cols-4">
                          <div>
                            <span className="block text-[9.5px] text-zinc-500">
                              Avg AI Score
                            </span>
                            <span className="text-sky-300">
                              {entry.aiAvgScore.toFixed(1)} / 10
                            </span>
                          </div>
                          <div>
                            <span className="block text-[9.5px] text-zinc-500">
                              Avg AI Rank
                            </span>
                            <span className="text-sky-200">
                              {entry.aiAvgRank !== null
                                ? `#${entry.aiAvgRank.toFixed(1)}`
                                : "—"}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[9.5px] text-zinc-500">
                              Best Streak
                            </span>
                            <span className="text-zinc-200">
                              {entry.longestStreak}d
                            </span>
                          </div>
                          <div>
                            <span className="block text-[9.5px] text-zinc-500">
                              Exact Sum
                            </span>
                            <span className="text-white">
                              {entry.dsaPoints}+{entry.corePoints}+
                              {entry.aiRankBonus}+{entry.streakBonusPoints}
                            </span>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      {entry.currentStreak > 0 ? (
                        <span className="inline-flex items-center gap-1 text-primary">
                          <Flame className="size-3.5" aria-hidden="true" />
                          {entry.currentStreak}d
                        </span>
                      ) : (
                        <span
                          className="text-xs text-zinc-500"
                          title="Missed a day — streak reset to 0"
                        >
                          0d
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1 font-mono text-[11px] tabular-nums">
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300">
                          {entry.easySolved}
                        </span>
                        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-300">
                          {entry.mediumSolved}
                        </span>
                        <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-rose-300">
                          {entry.hardSolved}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-emerald-300 tabular-nums">
                      {entry.dsaPoints}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      <div className="text-sky-300">{entry.aiScoreTotal}</div>
                      <div className="text-[10px] text-zinc-500">
                        {entry.corePoints} + {entry.aiRankBonus}r
                        {entry.aiAvgRank !== null
                          ? ` · #${entry.aiAvgRank.toFixed(1)}`
                          : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      <span
                        className={
                          entry.streakBonusPoints > 0
                            ? "text-primary"
                            : "text-zinc-600"
                        }
                      >
                        +{entry.streakBonusPoints}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-base font-bold text-white tabular-nums">
                      {entry.totalPoints}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-white/[0.02] px-4 py-3 text-xs text-zinc-400">
          <span className="font-mono tabular-nums">
            {pagination.page === 1 && !debouncedSearch
              ? `Top ${entries.length}`
              : `Showing ${entries.length}`}{" "}
            of {pagination.totalItems} competitor
            {pagination.totalItems === 1 ? "" : "s"} · Auto-updates every 30s ·
            Click any row for breakdown
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 gap-1 border-white/10 bg-white/[0.02] px-2.5 text-xs text-zinc-200 disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" />
              Prev
            </Button>
            <span className="font-mono text-xs text-zinc-300 tabular-nums">
              {pagination.page} / {pagination.totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="h-8 gap-1 border-white/10 bg-white/[0.02] px-2.5 text-xs text-zinc-200 disabled:opacity-40"
            >
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
