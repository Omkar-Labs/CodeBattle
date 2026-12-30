"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Puzzle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

const STEPS = [
  {
    step: "01",
    title: "Install the CodeBattle Sync Extension",
    detail:
      "Add the Chrome extension to capture your accepted LeetCode submissions automatically.",
  },
  {
    step: "02",
    title: "Pin it to your Chrome toolbar",
    detail:
      "Keep the extension active while solving daily DSA problems on leetcode.com.",
  },
  {
    step: "03",
    title: "Auto-sync points & daily streak",
    detail:
      "Every accepted problem awards Easy (+30), Medium (+60), or Hard (+100) points straight to your rank.",
  },
];

export function LoginGate() {
  const [hasProceeded, setHasProceeded] = useState(false);

  if (hasProceeded) {
    return <LoginForm onBackToExtension={() => setHasProceeded(false)} />;
  }

  return (
    <Card className="w-full max-w-lg border-white/10 bg-[#111117] shadow-[0_28px_80px_-24px_rgba(0,0,0,0.85)]">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-primary">
            <Puzzle className="size-3.5" aria-hidden="true" />
            Step 1 of 2 · Extension Check
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400">
            <Globe className="size-3.5 text-zinc-400" aria-hidden="true" />
            Chrome Required for DSA
          </span>
        </div>

        <CardTitle className="font-display text-3xl font-bold uppercase tracking-tight text-white">
          Install the CodeBattle Extension
        </CardTitle>
        <CardDescription className="text-sm leading-relaxed text-zinc-400">
          Before signing in, make sure you have the LeetCode submission tracker
          extension ready so your solved DSA problems count toward the 45-day
          leaderboard.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2.5">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="flex items-start gap-3.5 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3.5"
            >
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/15 font-mono text-xs font-semibold text-primary">
                {item.step}
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-zinc-100">
                  {item.title}
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3.5 py-3 text-xs text-emerald-200">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-emerald-400" />
          <p className="leading-relaxed">
            <span className="font-semibold text-emerald-300">
              Challenge starts Jan 5:
            </span>{" "}
            Extension publishing is scheduled ahead of Day 1 kickoff. You can
            proceed right now to explore Day 1 in Test Mode and test Core LLM
            questions.
          </p>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-3 border-t border-white/[0.06] pt-5">
        <Button
          type="button"
          onClick={() => setHasProceeded(true)}
          className="h-11 w-full gap-2 rounded-md bg-primary font-sans text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(255,90,31,0.65)] transition-all hover:bg-[#ff6d38]"
        >
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <span>Proceed to Log In</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="size-3.5 text-zinc-500" aria-hidden="true" />
          Read-only submission verification · Never touches LeetCode credentials
        </p>
      </CardFooter>
    </Card>
  );
}
