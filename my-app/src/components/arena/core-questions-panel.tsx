"use client";

import {
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Lock,
  Send,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  DailyCoreQuestionDto,
  UserArenaStats,
} from "@/lib/challenge-data";

export function CoreQuestionsPanel({
  questions: initialQuestions,
  usingLocalFallback,
  onStatsUpdated,
}: {
  questions: DailyCoreQuestionDto[];
  usingLocalFallback: boolean;
  onStatsUpdated?: (stats: UserArenaStats) => void;
}) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initialQuestions);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const q of initialQuestions) {
      map[q.id] = q.submission?.answer ?? "";
    }
    return map;
  });
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copyBlockedNotice, setCopyBlockedNotice] = useState<string | null>(
    null
  );

  function triggerBlockedNotice(action: string) {
    setCopyBlockedNotice(
      `${action} is disabled in Core Q&A blocks. Write your answer from memory.`
    );
  }

  function blockClipboard(
    e: ClipboardEvent<HTMLElement> | DragEvent<HTMLElement> | MouseEvent<HTMLElement>,
    action: string
  ) {
    e.preventDefault();
    triggerBlockedNotice(action);
  }

  function blockShortcuts(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && ["c", "v", "x"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      triggerBlockedNotice("Copy, cut, and paste");
    }
  }

  async function handleSubmit(question: DailyCoreQuestionDto) {
    const answer = (answers[question.id] ?? "").trim();
    if (answer.length < 15) {
      setErrors((prev) => ({
        ...prev,
        [question.id]: "Write at least 15 characters before submitting.",
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, [question.id]: "" }));
    setSubmittingId(question.id);

    try {
      const res = await fetch("/api/submissions/core", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          answer,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrors((prev) => ({
          ...prev,
          [question.id]: data?.error ?? "Evaluation failed. Please try again.",
        }));
        return;
      }

      setQuestions((prev) =>
        prev.map((q) =>
          q.id === question.id
            ? {
                ...q,
                submission: {
                  id: data.submission.id,
                  answer: data.submission.answer,
                  score: data.submission.score,
                  llmScore: data.submission.llmScore,
                  aiRank: data.submission.aiRank ?? null,
                  aiRankPoints: data.submission.aiRankPoints ?? 0,
                  matchedKeywords: data.submission.matchedKeywords,
                  missingKeywords: data.submission.missingKeywords,
                  feedback: data.submission.feedback,
                  evaluationSource: data.submission.evaluationSource,
                  evaluatedAt: data.submission.evaluatedAt,
                },
              }
            : q
        )
      );

      if (data.stats && onStatsUpdated) {
        onStatsUpdated(data.stats);
      }
      router.refresh();
    } catch {
      setErrors((prev) => ({
        ...prev,
        [question.id]: "Network error while sending answer to evaluator.",
      }));
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header & Anti-Cheat Notice */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111117] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Core Concept Q&amp;A
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-300">
            <Lock className="size-3" aria-hidden="true" />
            Copy/Paste Blocked
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
          Your responses are evaluated by{" "}
          <span className="font-medium text-zinc-200">Amazon Bedrock</span>{" "}
          against 7 hidden technical keywords per question (up to 40 quality pts
          + up to 10 AI rank bonus pts).
        </p>

        {copyBlockedNotice && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
          >
            <ShieldAlert className="size-4 shrink-0 text-rose-400" />
            <span>{copyBlockedNotice}</span>
          </div>
        )}

        {usingLocalFallback && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-400" />
            <span>
              Database not synced yet — run{" "}
              <code className="font-mono text-[11px]">
                npx prisma db push --config prisma7.config.ts && npm run db:seed
              </code>{" "}
              to persist Core &amp; DSA submissions.
            </span>
          </div>
        )}
      </div>

      {/* 3 Question & Answer Blocks (copy/paste blocked) */}
      {questions.map((q) => {
        const sub = q.submission;
        const val = answers[q.id] ?? "";
        const err = errors[q.id];
        const isSaving = submittingId === q.id;

        return (
          <div
            key={q.id}
            onCopy={(e) => blockClipboard(e, "Copying")}
            onCut={(e) => blockClipboard(e, "Cutting")}
            onContextMenu={(e) => blockClipboard(e, "Right-click menu")}
            className="rounded-xl border border-white/[0.08] bg-[#111117] p-4 shadow-sm"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Question 0{q.order}
              </span>
              {sub ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  {sub.score}/{q.maxPoints} pts ({sub.llmScore}/10)
                  {sub.aiRank !== null ? ` · #${sub.aiRank} (+${sub.aiRankPoints}r)` : ""}
                </span>
              ) : (
                <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                  Max {q.maxPoints} + 10 rank pts
                </span>
              )}
            </div>

            {/* Question Prompt (non-selectable, non-copyable) */}
            <p className="select-none text-sm font-medium leading-relaxed text-zinc-100">
              {q.prompt}
            </p>

            {/* Answer Textarea (paste/copy/cut/drop strictly blocked) */}
            <div className="mt-3">
              <label htmlFor={`core-answer-${q.id}`} className="sr-only">
                Answer for question {q.order}
              </label>
              <textarea
                id={`core-answer-${q.id}`}
                rows={4}
                value={val}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                onPaste={(e) => blockClipboard(e, "Pasting")}
                onCopy={(e) => blockClipboard(e, "Copying")}
                onCut={(e) => blockClipboard(e, "Cutting")}
                onDrop={(e) => blockClipboard(e, "Drag-and-drop")}
                onContextMenu={(e) => blockClipboard(e, "Right-click menu")}
                onKeyDown={blockShortcuts}
                placeholder="Type your explanation here (copy/paste disabled)..."
                disabled={usingLocalFallback}
                className="w-full resize-y rounded-lg border border-white/[0.1] bg-[#0a0a0f] px-3 py-2.5 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            {err && (
              <p role="alert" className="mt-2 text-xs text-rose-400">
                {err}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                {val.trim().length} chars
              </span>

              <Button
                type="button"
                size="sm"
                disabled={isSaving || usingLocalFallback}
                onClick={() => handleSubmit(q)}
                className="h-9 gap-1.5 rounded-md bg-primary px-4 font-sans text-xs font-semibold text-white hover:bg-[#ff6d38] disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Send className="size-3.5" />
                )}
                <span>{sub ? "Re-evaluate Answer" : "Submit Answer"}</span>
              </Button>
            </div>

            {/* Evaluation Feedback */}
            {sub && (
              <div className="mt-4 space-y-2.5 rounded-lg border border-white/[0.07] bg-black/30 p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono uppercase tracking-wider text-zinc-400">
                    Evaluation Feedback
                  </span>
                  <span className="font-mono text-zinc-500">
                    {sub.evaluationSource === "BEDROCK"
                      ? "Amazon Bedrock"
                      : "Keyword Preview"}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-zinc-300">
                  {sub.feedback}
                </p>

                {sub.matchedKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {sub.matchedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300"
                      >
                        ✓ {kw}
                      </span>
                    ))}
                  </div>
                )}

                {sub.missingKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {sub.missingKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-500"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
