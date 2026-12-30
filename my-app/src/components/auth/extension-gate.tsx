"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  Lock,
  Puzzle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoginForm } from "@/components/auth/login-form";
import { SignupForm } from "@/components/auth/signup-form";

const SETUP_STEPS = [
  {
    number: "01",
    title: "Add the CodeBattle Sync extension",
    description:
      "Install on Chrome, Arc, Brave, or Edge to link your LeetCode submissions automatically.",
  },
  {
    number: "02",
    title: "Pin it while solving daily problems",
    description:
      "Keep the extension enabled when you open today's 3 problems on leetcode.com.",
  },
  {
    number: "03",
    title: "Automatic points & streak tracking",
    description:
      "Accepted solutions award Easy (+30), Medium (+60), or Hard (+100) pts straight to your rank.",
  },
];

export function ExtensionGate({ mode }: { mode: "login" | "signup" }) {
  const [hasProceeded, setHasProceeded] = useState(false);

  if (hasProceeded) {
    return mode === "login" ? (
      <LoginForm onBackToExtension={() => setHasProceeded(false)} />
    ) : (
      <SignupForm onBackToExtension={() => setHasProceeded(false)} />
    );
  }

  const ctaLabel =
    mode === "login" ? "Continue to Sign In" : "Continue to Create Account";

  return (
    <div className="relative w-full max-w-[920px] animate-hero-rise">
      {/* Subtle ambient depth glow */}
      <div
        className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl bg-[radial-gradient(ellipse_at_top_left,rgba(255,90,31,0.12),transparent_60%)] blur-2xl"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0e13]/95 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl lg:grid-cols-12">
        {/* Left Context & Product Preview Column */}
        <div className="flex flex-col justify-between gap-8 border-b border-white/[0.06] bg-[#121218] p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-400">
                <span className="size-1.5 rounded-full bg-primary" />
                Step 01 of 02
              </span>
              <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                {mode === "login" ? "Sign In" : "Sign Up"}
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="font-sans text-2xl font-semibold tracking-tight text-white">
                Connect the browser extension
              </h1>
              <p className="text-sm leading-relaxed text-zinc-400">
                CodeBattle verifies your daily LeetCode submissions in real
                time through a lightweight browser extension.
              </p>
            </div>
          </div>

          {/* Minimalist Extension Popup Preview */}
          <div className="rounded-xl border border-white/[0.08] bg-[#09090d] p-4 shadow-inner">
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-2.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                <Lock className="size-3 text-zinc-600" aria-hidden="true" />
                <span className="truncate">leetcode.com/problems/...</span>
              </div>
              <span className="inline-flex items-center gap-1 rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                <Puzzle className="size-2.5 text-primary" aria-hidden="true" />
                Sync
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                  <span className="relative flex size-2" aria-hidden="true">
                    <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                  </span>
                  CodeBattle Sync
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                  Listening
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Check className="size-3 text-emerald-400" aria-hidden="true" />
                  Accepted · 14 ms
                </span>
                <span className="font-semibold text-primary tabular-nums">
                  +30 pts
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Setup Checklist & Action Column */}
        <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-7">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-sans text-sm font-medium text-zinc-200">
                Extension setup overview
              </h2>
              <span className="font-mono text-[11px] text-zinc-500">
                Chrome · Edge · Brave
              </span>
            </div>

            <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
              {SETUP_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="flex items-start gap-4 py-3.5"
                >
                  <span className="mt-0.5 font-mono text-xs font-medium text-zinc-500 tabular-nums">
                    {step.number}
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-zinc-100">
                      {step.title}
                    </p>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-400">
              <span className="font-medium text-zinc-200">
                Pre-launch note:
              </span>{" "}
              The Chrome Web Store release opens ahead of the Jan 5 kickoff.
              Continue now to enter Test Mode and preview Day 1.
            </div>
          </div>

          <div className="space-y-3">
            <Button
              type="button"
              onClick={() => setHasProceeded(true)}
              className="group h-11 w-full gap-2 rounded-md bg-primary font-sans text-sm font-semibold text-white shadow-[0_1px_0_0_rgba(255,255,255,0.2)_inset,0_10px_28px_-10px_rgba(255,90,31,0.7)] transition-all duration-150 hover:bg-[#ff6d38] active:scale-[0.99]"
            >
              <span>{ctaLabel}</span>
              <ArrowRight
                className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="size-3.5 text-zinc-500" aria-hidden="true" />
              Read-only verification · Never accesses your LeetCode password
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
