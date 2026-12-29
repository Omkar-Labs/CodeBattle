"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type ChallengeSummary = {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: "DSA" | "CONCEPT" | "SYSTEM_DESIGN";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  points: number;
  createdAt: string;
};

export type CreateChallengeInput = {
  title: string;
  description: string;
  type: ChallengeSummary["type"];
  difficulty: ChallengeSummary["difficulty"];
  points?: number;
};

export const challengeKeys = {
  all: ["challenges"] as const,
};

async function fetchChallenges(): Promise<ChallengeSummary[]> {
  const res = await fetch("/api/challenges");
  if (!res.ok) {
    throw new Error("Failed to load challenges");
  }
  const data = (await res.json()) as { challenges: ChallengeSummary[] };
  return data.challenges;
}

async function createChallenge(
  input: CreateChallengeInput
): Promise<ChallengeSummary> {
  const res = await fetch("/api/challenges", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error ?? "Failed to create challenge");
  }

  const data = (await res.json()) as { challenge: ChallengeSummary };
  return data.challenge;
}

export function useChallenges() {
  return useQuery({
    queryKey: challengeKeys.all,
    queryFn: fetchChallenges,
  });
}

export function useCreateChallenge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createChallenge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: challengeKeys.all });
    },
  });
}
