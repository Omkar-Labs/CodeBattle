"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  LeaderboardResponse,
  LeaderboardSort,
} from "@/lib/leaderboard-redis";
import type { QuestionRankBreakdownItem } from "@/app/api/leaderboard/me/route";

export type LeaderboardFilters = {
  scope: string;
  sort: LeaderboardSort;
  search: string;
  includeBots: boolean;
  page: number;
  pageSize: number;
};

export type MyLeaderboardBreakdown = {
  streak: {
    storedStreak: number;
    effectiveStreak: number;
    longestStreak: number;
    lastActiveDay: number | null;
    activeDay: number;
    streakBonusPoints: number;
    streakBroken: boolean;
  };
  questionRankings: QuestionRankBreakdownItem[];
  source: "REDIS" | "POSTGRES" | "PREVIEW";
};

export const leaderboardKeys = {
  all: ["leaderboard"] as const,
  list: (filters: LeaderboardFilters) => ["leaderboard", filters] as const,
  me: ["leaderboard", "me"] as const,
};

async function fetchLeaderboard(
  filters: LeaderboardFilters
): Promise<LeaderboardResponse> {
  const params = new URLSearchParams({
    scope: filters.scope,
    sort: filters.sort,
    page: String(filters.page),
    pageSize: String(filters.pageSize),
    includeBots: String(filters.includeBots),
  });
  if (filters.search.trim()) {
    params.set("search", filters.search.trim());
  }

  const res = await fetch(`/api/leaderboard?${params.toString()}`);
  if (!res.ok) {
    throw new Error("Failed to load leaderboard standings.");
  }
  return res.json() as Promise<LeaderboardResponse>;
}

async function fetchMyBreakdown(): Promise<MyLeaderboardBreakdown> {
  const res = await fetch("/api/leaderboard/me");
  if (!res.ok) {
    throw new Error("Failed to load your AI question rankings.");
  }
  return res.json() as Promise<MyLeaderboardBreakdown>;
}

export function useLeaderboard(
  filters: LeaderboardFilters,
  initialData?: LeaderboardResponse
) {
  return useQuery({
    queryKey: leaderboardKeys.list(filters),
    queryFn: () => fetchLeaderboard(filters),
    initialData,
    staleTime: 15_000,
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useMyLeaderboardBreakdown(enabled: boolean) {
  return useQuery({
    queryKey: leaderboardKeys.me,
    queryFn: fetchMyBreakdown,
    enabled,
    staleTime: 30_000,
  });
}
