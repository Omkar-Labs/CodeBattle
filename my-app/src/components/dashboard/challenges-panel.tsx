"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useChallenges,
  useCreateChallenge,
  type ChallengeSummary,
} from "@/hooks/use-challenges";

export function ChallengesPanel() {
  const { data: challenges, isLoading, isError, error } = useChallenges();
  const createChallenge = useCreateChallenge();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<ChallengeSummary["type"]>("DSA");
  const [difficulty, setDifficulty] =
    useState<ChallengeSummary["difficulty"]>("EASY");

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await createChallenge.mutateAsync({
      title: title.trim(),
      description: description.trim(),
      type,
      difficulty,
    });
    setTitle("");
    setDescription("");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Challenges</CardTitle>
          <CardDescription>
            Fetched via TanStack Query from{" "}
            <code className="font-mono text-xs">GET /api/challenges</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          )}

          {isError && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error instanceof Error
                ? error.message
                : "Could not load challenges. Check that PostgreSQL is running and migrations are pushed."}
            </p>
          )}

          {!isLoading && !isError && challenges?.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No challenges yet. Create your first DSA or concept challenge on
              the right.
            </p>
          )}

          {!isLoading && !isError && challenges && challenges.length > 0 && (
            <ul className="flex flex-col gap-3">
              {challenges.map((challenge) => (
                <li
                  key={challenge.id}
                  className="flex items-start justify-between gap-4 rounded-lg border p-4"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">{challenge.title}</span>
                    <span className="text-sm text-muted-foreground line-clamp-2">
                      {challenge.description}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <Badge variant="secondary">{challenge.type}</Badge>
                    <Badge variant="outline">
                      {challenge.difficulty} · {challenge.points} pts
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quick Create</CardTitle>
          <CardDescription>
            Starter mutation via{" "}
            <code className="font-mono text-xs">POST /api/challenges</code>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="challenge-title">Title</FieldLabel>
                <Input
                  id="challenge-title"
                  placeholder="Two Sum"
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="challenge-desc">Description</FieldLabel>
                <Input
                  id="challenge-desc"
                  placeholder="Return indices of two numbers that add up to target."
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="challenge-type">Type</FieldLabel>
                  <select
                    id="challenge-type"
                    value={type}
                    onChange={(e) =>
                      setType(e.target.value as ChallengeSummary["type"])
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="DSA">DSA</option>
                    <option value="CONCEPT">Concept</option>
                    <option value="SYSTEM_DESIGN">System Design</option>
                  </select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="challenge-diff">Difficulty</FieldLabel>
                  <select
                    id="challenge-diff"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(
                        e.target.value as ChallengeSummary["difficulty"]
                      )
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </Field>
              </div>

              {createChallenge.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {createChallenge.error instanceof Error
                    ? createChallenge.error.message
                    : "Failed to create challenge."}
                </p>
              )}

              <Button type="submit" disabled={createChallenge.isPending}>
                {createChallenge.isPending ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : (
                  <Plus data-icon="inline-start" />
                )}
                Add Challenge
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
