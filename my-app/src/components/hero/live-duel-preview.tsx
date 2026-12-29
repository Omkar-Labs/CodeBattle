"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Terminal, Trophy, Zap } from "lucide-react";

export type DuelLanguage = "ts" | "rust" | "python" | "go";

type CodeToken = {
  text: string;
  tone?: "keyword" | "fn" | "type" | "num" | "comment" | "plain" | "accent";
};

type DuelSnippet = {
  id: DuelLanguage;
  label: string;
  filename: string;
  complexity: string;
  lines: CodeToken[][];
  tests: { name: string; ms: string }[];
};

export const DUEL_LANGUAGES: DuelSnippet[] = [
  {
    id: "ts",
    label: "TypeScript",
    filename: "solution.ts",
    complexity: "O(n) time · O(n) space",
    lines: [
      [
        { text: "export function ", tone: "keyword" },
        { text: "twoSum", tone: "fn" },
        { text: "(nums: ", tone: "plain" },
        { text: "number[]", tone: "type" },
        { text: ", target: ", tone: "plain" },
        { text: "number", tone: "type" },
        { text: ") {", tone: "plain" },
      ],
      [
        { text: "  const ", tone: "keyword" },
        { text: "seen", tone: "plain" },
        { text: " = ", tone: "plain" },
        { text: "new ", tone: "keyword" },
        { text: "Map", tone: "type" },
        { text: "<number, number>();", tone: "plain" },
      ],
      [
        { text: "  for ", tone: "keyword" },
        { text: "(let i = ", tone: "plain" },
        { text: "0", tone: "num" },
        { text: "; i < nums.length; i++) {", tone: "plain" },
      ],
      [
        { text: "    const ", tone: "keyword" },
        { text: "need", tone: "plain" },
        { text: " = target - nums[i];", tone: "plain" },
      ],
      [
        { text: "    if ", tone: "keyword" },
        { text: "(seen.", tone: "plain" },
        { text: "has", tone: "fn" },
        { text: "(need)) ", tone: "plain" },
        { text: "return ", tone: "keyword" },
        { text: "[seen.", tone: "plain" },
        { text: "get", tone: "fn" },
        { text: "(need)!, i];", tone: "plain" },
      ],
      [
        { text: "    seen.", tone: "plain" },
        { text: "set", tone: "fn" },
        { text: "(nums[i], i);", tone: "plain" },
      ],
      [{ text: "  }", tone: "plain" }],
      [
        { text: "  return ", tone: "keyword" },
        { text: "[];", tone: "plain" },
      ],
      [{ text: "}", tone: "plain" }],
    ],
    tests: [
      { name: "nums = [2, 7, 11, 15], target = 9", ms: "0.4ms" },
      { name: "nums = [3, 2, 4], target = 6", ms: "0.3ms" },
      { name: "10k stress benchmark", ms: "1.8ms" },
    ],
  },
  {
    id: "rust",
    label: "Rust",
    filename: "solution.rs",
    complexity: "O(n) time · Zero alloc clone",
    lines: [
      [
        { text: "pub fn ", tone: "keyword" },
        { text: "two_sum", tone: "fn" },
        { text: "(nums: &", tone: "plain" },
        { text: "[i32]", tone: "type" },
        { text: ", target: ", tone: "plain" },
        { text: "i32", tone: "type" },
        { text: ") -> ", tone: "plain" },
        { text: "[usize; 2]", tone: "type" },
        { text: " {", tone: "plain" },
      ],
      [
        { text: "    let mut ", tone: "keyword" },
        { text: "seen", tone: "plain" },
        { text: " = ", tone: "plain" },
        { text: "HashMap", tone: "type" },
        { text: "::", tone: "plain" },
        { text: "with_capacity", tone: "fn" },
        { text: "(nums.len());", tone: "plain" },
      ],
      [
        { text: "    for ", tone: "keyword" },
        { text: "(i, &n) ", tone: "plain" },
        { text: "in ", tone: "keyword" },
        { text: "nums.iter().", tone: "plain" },
        { text: "enumerate", tone: "fn" },
        { text: "() {", tone: "plain" },
      ],
      [
        { text: "        if let ", tone: "keyword" },
        { text: "Some(&j)", tone: "type" },
        { text: " = seen.", tone: "plain" },
        { text: "get", tone: "fn" },
        { text: "(&(target - n)) {", tone: "plain" },
      ],
      [
        { text: "            return ", tone: "keyword" },
        { text: "[j, i];", tone: "plain" },
      ],
      [{ text: "        }", tone: "plain" }],
      [
        { text: "        seen.", tone: "plain" },
        { text: "insert", tone: "fn" },
        { text: "(n, i);", tone: "plain" },
      ],
      [{ text: "    }", tone: "plain" }],
      [
        { text: "    unreachable!", tone: "accent" },
        { text: "()", tone: "plain" },
      ],
      [{ text: "}", tone: "plain" }],
    ],
    tests: [
      { name: "nums = [2, 7, 11, 15], target = 9", ms: "0.1ms" },
      { name: "nums = [3, 2, 4], target = 6", ms: "0.1ms" },
      { name: "10k stress benchmark", ms: "0.4ms" },
    ],
  },
  {
    id: "python",
    label: "Python",
    filename: "solution.py",
    complexity: "O(n) time · Dict lookup",
    lines: [
      [
        { text: "def ", tone: "keyword" },
        { text: "two_sum", tone: "fn" },
        { text: "(nums: ", tone: "plain" },
        { text: "list[int]", tone: "type" },
        { text: ", target: ", tone: "plain" },
        { text: "int", tone: "type" },
        { text: ") -> ", tone: "plain" },
        { text: "list[int]", tone: "type" },
        { text: ":", tone: "plain" },
      ],
      [
        { text: "    seen: ", tone: "plain" },
        { text: "dict[int, int]", tone: "type" },
        { text: " = {}", tone: "plain" },
      ],
      [
        { text: "    for ", tone: "keyword" },
        { text: "i, n ", tone: "plain" },
        { text: "in ", tone: "keyword" },
        { text: "enumerate", tone: "fn" },
        { text: "(nums):", tone: "plain" },
      ],
      [
        { text: "        need", tone: "plain" },
        { text: " = target - n", tone: "plain" },
      ],
      [
        { text: "        if ", tone: "keyword" },
        { text: "need ", tone: "plain" },
        { text: "in ", tone: "keyword" },
        { text: "seen:", tone: "plain" },
      ],
      [
        { text: "            return ", tone: "keyword" },
        { text: "[seen[need], i]", tone: "plain" },
      ],
      [{ text: "        seen[n] = i", tone: "plain" }],
      [
        { text: "    return ", tone: "keyword" },
        { text: "[]", tone: "plain" },
      ],
    ],
    tests: [
      { name: "nums = [2, 7, 11, 15], target = 9", ms: "0.6ms" },
      { name: "nums = [3, 2, 4], target = 6", ms: "0.5ms" },
      { name: "10k stress benchmark", ms: "2.4ms" },
    ],
  },
  {
    id: "go",
    label: "Go",
    filename: "solution.go",
    complexity: "O(n) time · Single pass",
    lines: [
      [
        { text: "func ", tone: "keyword" },
        { text: "twoSum", tone: "fn" },
        { text: "(nums ", tone: "plain" },
        { text: "[]int", tone: "type" },
        { text: ", target ", tone: "plain" },
        { text: "int", tone: "type" },
        { text: ") ", tone: "plain" },
        { text: "[]int", tone: "type" },
        { text: " {", tone: "plain" },
      ],
      [
        { text: "    seen := ", tone: "plain" },
        { text: "make", tone: "fn" },
        { text: "(", tone: "plain" },
        { text: "map[int]int", tone: "type" },
        { text: ", ", tone: "plain" },
        { text: "len", tone: "fn" },
        { text: "(nums))", tone: "plain" },
      ],
      [
        { text: "    for ", tone: "keyword" },
        { text: "i, n := ", tone: "plain" },
        { text: "range ", tone: "keyword" },
        { text: "nums {", tone: "plain" },
      ],
      [
        { text: "        if ", tone: "keyword" },
        { text: "j, ok := seen[target-n]; ok {", tone: "plain" },
      ],
      [
        { text: "            return ", tone: "keyword" },
        { text: "[]int", tone: "type" },
        { text: "{j, i}", tone: "plain" },
      ],
      [{ text: "        }", tone: "plain" }],
      [{ text: "        seen[n] = i", tone: "plain" }],
      [{ text: "    }", tone: "plain" }],
      [
        { text: "    return ", tone: "keyword" },
        { text: "nil", tone: "accent" },
      ],
      [{ text: "}", tone: "plain" }],
    ],
    tests: [
      { name: "nums = [2, 7, 11, 15], target = 9", ms: "0.2ms" },
      { name: "nums = [3, 2, 4], target = 6", ms: "0.2ms" },
      { name: "10k stress benchmark", ms: "0.7ms" },
    ],
  },
];

const TONE_CLASS: Record<NonNullable<CodeToken["tone"]>, string> = {
  keyword: "text-[#ff8a5b]",
  fn: "text-[#e9f5d0]",
  type: "text-[#93c5fd]",
  num: "text-[#c2fa63]",
  comment: "text-zinc-500",
  accent: "text-[#ff5a1f]",
  plain: "text-zinc-300",
};

type LiveDuelPreviewProps = {
  language: DuelLanguage;
  onLanguageChange: (lang: DuelLanguage) => void;
};

type DuelProgressState = {
  typedChars: number;
  testsPassed: number;
  isDone: boolean;
};

function LiveDuelCardInner({
  language,
  onLanguageChange,
}: LiveDuelPreviewProps) {
  const snippet = useMemo(
    () =>
      DUEL_LANGUAGES.find((item) => item.id === language) ?? DUEL_LANGUAGES[0],
    [language]
  );

  const { totalChars, lineOffsets, tokenOffsetsByLine } = useMemo(() => {
    let runningOffset = 0;
    const offsets: number[] = [];
    const tokOffsets: number[][] = [];

    for (const line of snippet.lines) {
      offsets.push(runningOffset);
      let lineRun = 0;
      const lineTokOffsets: number[] = [];
      for (const tok of line) {
        lineTokOffsets.push(lineRun);
        lineRun += tok.text.length;
      }
      tokOffsets.push(lineTokOffsets);
      runningOffset += lineRun;
    }

    return {
      totalChars: runningOffset,
      lineOffsets: offsets,
      tokenOffsetsByLine: tokOffsets,
    };
  }, [snippet]);

  const [cycle, setCycle] = useState(0);
  const [progress, setProgress] = useState<DuelProgressState>(() => ({
    typedChars: 0,
    testsPassed: 0,
    isDone: false,
  }));

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    if (prefersReduced) {
      const raf = window.requestAnimationFrame(() => {
        setProgress({
          typedChars: totalChars,
          testsPassed: snippet.tests.length,
          isDone: true,
        });
      });
      return () => window.cancelAnimationFrame(raf);
    }

    let currentChar = 0;
    let testIndex = 0;
    let testTimer: number | null = null;
    let resetTimer: number | null = null;

    const typingTimer = window.setInterval(() => {
      currentChar += Math.random() < 0.35 ? 4 : 3;
      if (currentChar >= totalChars) {
        currentChar = totalChars;
        setProgress({ typedChars: totalChars, testsPassed: 0, isDone: false });
        window.clearInterval(typingTimer);

        testTimer = window.setInterval(() => {
          testIndex += 1;
          const finished = testIndex >= snippet.tests.length;
          setProgress({
            typedChars: totalChars,
            testsPassed: testIndex,
            isDone: finished,
          });
          if (finished) {
            if (testTimer !== null) window.clearInterval(testTimer);
            resetTimer = window.setTimeout(() => {
              setProgress({ typedChars: 0, testsPassed: 0, isDone: false });
              setCycle((c) => c + 1);
            }, 3400);
          }
        }, 420);
      } else {
        setProgress((prev) => ({
          ...prev,
          typedChars: currentChar,
        }));
      }
    }, 34);

    return () => {
      window.clearInterval(typingTimer);
      if (testTimer !== null) window.clearInterval(testTimer);
      if (resetTimer !== null) window.clearTimeout(resetTimer);
    };
  }, [snippet, totalChars, cycle]);

  const { typedChars, testsPassed, isDone } = progress;

  const playerProgress = Math.round(
    totalChars > 0 ? Math.min(100, (typedChars / totalChars) * 100) : 0
  );
  // Opponent lags slightly behind so tension stays high
  const rivalProgress = isDone
    ? 91
    : Math.max(8, Math.min(92, Math.round(playerProgress * 0.86 + 6)));

  return (
    <div className="relative mx-auto w-full max-w-[540px] lg:ml-auto lg:mr-0">
      {/* Soft ambient back-glow matching blade heat */}
      <div
        className="pointer-events-none absolute -inset-4 -z-10 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(255,90,31,0.16),transparent_68%)] blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-xl border border-white/[0.09] bg-[#0c0c11]/88 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        {/* Subtle animated hairline beam along the top edge */}
        <div
          className="card-shimmer-top pointer-events-none absolute inset-x-0 top-0 h-px"
          aria-hidden="true"
        />

        {/* Window Chrome & Language Tabs */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Terminal className="size-3.5 text-primary" aria-hidden="true" />
            <span className="font-mono text-xs font-medium text-zinc-200">
              {snippet.filename}
            </span>
          </div>

          <div
            className="flex items-center gap-0.5 rounded-md border border-white/[0.06] bg-black/40 p-0.5"
            role="tablist"
            aria-label="Duel language"
          >
            {DUEL_LANGUAGES.map((lang) => {
              const active = lang.id === language;
              return (
                <button
                  key={lang.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onLanguageChange(lang.id)}
                  className={`rounded px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-wide transition-all duration-150 ${
                    active
                      ? "bg-white/[0.12] text-white shadow-sm"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {lang.id === "python"
                    ? "PY"
                    : lang.id === "rust"
                      ? "RS"
                      : lang.id.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Match Race Bars */}
        <div className="grid grid-cols-2 gap-4 border-b border-white/[0.06] bg-black/25 px-4 py-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-white">
                <span className="size-1.5 rounded-full bg-primary" />
                you
              </span>
              <span className="text-zinc-400 tabular-nums">
                {playerProgress}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d84100] to-[#ff7a45] transition-[width] duration-150 ease-out"
                style={{ width: `${playerProgress}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="flex items-center gap-1.5 text-zinc-400">
                <span className="size-1.5 rounded-full bg-zinc-500" />
                @mira_k
              </span>
              <span className="text-zinc-500 tabular-nums">
                {rivalProgress}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-zinc-500/70 transition-[width] duration-300 ease-out"
                style={{ width: `${rivalProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Animated Code Editor Surface */}
        <div className="min-h-[228px] px-4 py-4 font-mono text-[12.5px] leading-[1.68] sm:px-5 sm:text-[13px]">
          <div className="space-y-0.5">
            {snippet.lines.map((line, lineIdx) => {
              const lineLength = line.reduce((s, t) => s + t.text.length, 0);
              const lineStart = lineOffsets[lineIdx] ?? 0;
              const visibleCount = Math.max(
                0,
                Math.min(lineLength, typedChars - lineStart)
              );
              const isCursorLine =
                !isDone &&
                typedChars >= lineStart &&
                typedChars <= lineStart + lineLength &&
                (typedChars < totalChars || lineIdx === snippet.lines.length - 1);

              return (
                <div
                  key={`${snippet.id}-${lineIdx}`}
                  className="flex items-baseline gap-4 whitespace-pre"
                >
                  <span className="w-4 shrink-0 select-none text-right text-[11px] text-zinc-600 tabular-nums">
                    {lineIdx + 1}
                  </span>
                  <span className="min-w-0 overflow-hidden">
                    {line.map((tok, tokIdx) => {
                      const tokStart = tokenOffsetsByLine[lineIdx]?.[tokIdx] ?? 0;
                      const sliceLen = Math.max(
                        0,
                        Math.min(tok.text.length, visibleCount - tokStart)
                      );
                      if (sliceLen === 0) return null;
                      return (
                        <span
                          key={tokIdx}
                          className={TONE_CLASS[tok.tone ?? "plain"]}
                        >
                          {tok.text.slice(0, sliceLen)}
                        </span>
                      );
                    })}
                    {isCursorLine && (
                      <span
                        className="animate-caret ml-px inline-block h-[14px] w-[2px] translate-y-[2px] bg-primary"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Test Suite Footer */}
        <div className="border-t border-white/[0.06] bg-black/35 px-4 py-3 sm:px-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500">
              Test Runner
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              {snippet.complexity}
            </span>
          </div>

          <div className="space-y-1.5">
            {snippet.tests.map((test, idx) => {
              const passed = idx < testsPassed;
              const running =
                !passed &&
                playerProgress === 100 &&
                idx === testsPassed;

              return (
                <div
                  key={test.name}
                  className="flex items-center justify-between gap-3 font-mono text-[11.5px]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {passed ? (
                      <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                    ) : running ? (
                      <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
                    ) : (
                      <span className="size-3.5 shrink-0 rounded-full border border-white/10" />
                    )}
                    <span
                      className={`truncate transition-colors duration-200 ${
                        passed ? "text-zinc-200" : "text-zinc-500"
                      }`}
                    >
                      {test.name}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 tabular-nums transition-opacity duration-200 ${
                      passed
                        ? "text-emerald-400 opacity-100"
                        : "text-zinc-600 opacity-60"
                    }`}
                  >
                    {passed ? test.ms : "—"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Victory / XP Banner */}
          <div
            className={`mt-3 flex items-center justify-between rounded-md border px-3 py-1.5 font-mono text-[11px] transition-all duration-300 ${
              isDone
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 opacity-100"
                : "border-white/[0.05] bg-white/[0.02] text-zinc-500 opacity-90"
            }`}
          >
            <span className="flex items-center gap-1.5 font-medium">
              {isDone ? (
                <>
                  <Trophy className="size-3.5 text-emerald-400" />
                  <span>All checks passed — 1st place</span>
                </>
              ) : (
                <>
                  <Zap className="size-3.5 text-primary/80" />
                  <span>Daily Duel #142 · Two Sum</span>
                </>
              )}
            </span>
            <span
              className={`font-semibold tabular-nums ${
                isDone ? "text-emerald-300" : "text-zinc-400"
              }`}
            >
              {isDone ? "+250 XP" : "LIVE"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LiveDuelPreview({
  language,
  onLanguageChange,
}: LiveDuelPreviewProps) {
  return (
    <LiveDuelCardInner
      key={language}
      language={language}
      onLanguageChange={onLanguageChange}
    />
  );
}
