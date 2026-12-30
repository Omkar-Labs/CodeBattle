"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Flame, ShieldCheck, Users } from "lucide-react";
import {
  DUEL_LANGUAGES,
  LiveDuelPreview,
  type DuelLanguage,
} from "@/components/hero/live-duel-preview";

const INITIAL_SECONDS = 4 * 3600 + 19 * 60 + 52;
const MAX_PARTICLES = 28;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
};

function formatCountdown(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function HeroArena() {
  // TODO: Replace INITIAL_SECONDS with the real Daily Quest deadline from Prisma/API
  const [remainingSeconds, setRemainingSeconds] = useState(INITIAL_SECONDS);
  const [language, setLanguage] = useState<DuelLanguage>("ts");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const artRef = useRef<HTMLDivElement | null>(null);

  // 1. Live Daily Duel Countdown Timer (tabular-nums)
  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // 2. Subtle ambient embers + damped pointer parallax on key art
  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    function resize() {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    }

    function spawnParticle(initial: boolean): Particle {
      return {
        x: width * (0.48 + Math.random() * 0.48),
        y: initial ? Math.random() * height : height * (0.55 + Math.random() * 0.42),
        vx: (Math.random() - 0.5) * 0.35 - 0.12,
        vy: -(0.35 + Math.random() * 0.85),
        radius: 0.9 + Math.random() * 1.6,
        alpha: 0.25 + Math.random() * 0.45,
        life: 0,
        maxLife: 130 + Math.random() * 160,
        color: Math.random() < 0.78 ? "#FF6B35" : "#FCD34D",
      };
    }

    function handleMouseMove(e: MouseEvent) {
      if (width < 1024) return;
      targetX = (e.clientX / Math.max(1, width) - 0.5) * -18;
      targetY = (e.clientY / Math.max(1, height) - 0.5) * -10;
    }

    resize();
    const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () =>
      spawnParticle(true)
    );

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    function tick() {
      if (!ctx) return;

      // Damped parallax lerp for buttery 60fps response
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;
      if (artRef.current) {
        artRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(p.life * 0.03) * 0.15;
        p.y += p.vy;
        p.life++;

        const progress = p.life / p.maxLife;
        const fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        if (fade <= 0 || p.y < -12) {
          particles[i] = spawnParticle(false);
          continue;
        }

        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <section
      id="arena"
      className="relative -mt-16 flex min-h-svh flex-col justify-between overflow-hidden bg-surface pt-16"
    >
      {/* Background: Subtle architectural hairline grid & soft ember warmth */}
      <div
        className="hero-grid pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />
      <div
        className="hero-ambient-glow pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />

      {/* Seamlessly masked ambient artwork (zero diagonal clip-path or harsh edge wedges) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          ref={artRef}
          className="hero-art-mask absolute inset-y-0 right-0 w-full opacity-55 will-change-transform lg:w-[76%] lg:opacity-65"
        >
          <Image
            src="/images/hero-arena.png"
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 76vw"
            className="animate-ambient-drift object-cover object-[70%_center] saturate-[0.88] contrast-[1.06]"
          />
        </div>
        <div className="hero-scrim absolute inset-0" />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
        />
      </div>

      {/* Main Content Stage */}
      <div className="relative z-20 flex flex-1 items-center">
        <div className="mx-auto w-full max-w-[1360px] px-6 py-14 lg:px-10 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Sharp Copy, Primary CTAs, Interactive Stack Selector */}
            <div className="flex flex-col items-start lg:col-span-6">
              {/* Restrained Live Status Pill */}
              <div
                className="animate-hero-rise mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-3.5 py-1.5 backdrop-blur-md"
                style={{ animationDelay: "40ms" }}
              >
                <span className="relative flex size-2" aria-hidden="true">
                  <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                </span>
                <span className="font-sans text-xs font-medium text-zinc-200">
                  Daily Duel #142
                </span>
                <span className="h-3 w-px bg-white/15" aria-hidden="true" />
                <span className="font-mono text-xs font-medium text-primary tabular-nums">
                  {formatCountdown(remainingSeconds)}
                </span>
              </div>

              {/* Monumental Display Headline */}
              <h1
                className="animate-hero-rise font-display text-[56px] font-extrabold uppercase leading-[0.92] tracking-[-0.02em] text-white text-balance sm:text-[72px] lg:text-[84px]"
                style={{ animationDelay: "120ms" }}
              >
                Your rivals already shipped{" "}
                <span className="bg-gradient-to-r from-[#ff6a33] via-[#ff5a1f] to-[#ff9b54] bg-clip-text text-transparent">
                  today.
                </span>
              </h1>

              {/* Crisp, Readable Inter Body Copy */}
              <p
                className="animate-hero-rise mt-5 max-w-[46ch] font-sans text-[16px] leading-[1.65] text-zinc-400 text-pretty sm:text-[17.5px]"
                style={{ animationDelay: "200ms" }}
              >
                Step into timed head-to-head coding duels, pass every test case
                faster than live opponents, and keep your daily streak alive
                before the clock hits zero.
              </p>

              {/* Primary & Secondary CTAs */}
              <div
                className="animate-hero-rise mt-8 flex flex-wrap items-center gap-3.5"
                style={{ animationDelay: "280ms" }}
              >
                <Link
                  href="/signup"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 font-sans text-sm font-semibold text-white shadow-[0_1px_0_0_rgba(255,255,255,0.22)_inset,0_12px_30px_-10px_rgba(255,90,31,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ff6c36] active:translate-y-0 active:scale-[0.98]"
                >
                  <span>Enter Daily Duel</span>
                  <ArrowRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center rounded-md border border-white/[0.12] bg-white/[0.03] px-6 font-sans text-sm font-medium text-zinc-200 backdrop-blur-sm transition-all duration-200 hover:border-white/25 hover:bg-white/[0.07] hover:text-white active:scale-[0.98]"
                >
                  Sign In to Arena
                </Link>
              </div>

              {/* Interactive Language Switcher tied to the live preview */}
              <div
                className="animate-hero-rise mt-9 flex flex-wrap items-center gap-2"
                style={{ animationDelay: "360ms" }}
              >
                <span className="mr-1 font-sans text-xs font-medium text-zinc-500">
                  Preview in:
                </span>
                {DUEL_LANGUAGES.map((lang) => {
                  const active = lang.id === language;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setLanguage(lang.id)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-all duration-150 ${
                        active
                          ? "border-primary/50 bg-primary/15 text-[#ff8b5e]"
                          : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Interactive Animated Live Duel Terminal */}
            <div
              className="animate-hero-card lg:col-span-6"
              style={{ animationDelay: "220ms" }}
            >
              <LiveDuelPreview
                language={language}
                onLanguageChange={setLanguage}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grounded Minimal Bottom Info Bar */}
      <footer className="relative z-20 w-full border-t border-white/[0.06] bg-surface/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-10">
          <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-2 font-sans font-medium">
              <Users className="size-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-zinc-200 tabular-nums">1,428</span> live duels now
            </span>
            <span className="inline-flex items-center gap-2 font-sans font-medium">
              <Flame className="size-3.5 text-primary" aria-hidden="true" />
              <span className="text-zinc-200 tabular-nums">+250 XP</span> daily bonus
            </span>
            <span className="hidden items-center gap-2 font-sans font-medium sm:inline-flex">
              <ShieldCheck className="size-3.5 text-zinc-500" aria-hidden="true" />
              Ranked Elo matchmaking
            </span>
          </div>

          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500 tabular-nums">
            Season 04 · Live Rankings
          </span>
        </div>
      </footer>
    </section>
  );
}
