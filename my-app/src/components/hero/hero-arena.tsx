"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Flame } from "lucide-react";

const INITIAL_SECONDS = 4 * 3600 + 19 * 60 + 52;
const CODE_GLYPHS = ["{ }", "=>", "!==", "0xFF", "&&", "fn()", "::"];
const MAX_PARTICLES = 44;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  isGlyph: boolean;
  glyph: string;
  color: string;
};

function formatCountdown(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)} REMAINING`;
}

export function HeroArena() {
  // TODO: Replace INITIAL_SECONDS with the real Daily Quest deadline from Prisma/API
  const [remainingSeconds, setRemainingSeconds] = useState(INITIAL_SECONDS);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // 1. Live Daily Quest Countdown Timer (tabular-nums)
  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // 2. Ember sparks, syntax projectiles & subtle pointer parallax
  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let pointerX = 0.68;
    let pointerY = 0.48;
    let rafId = 0;

    function resize() {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    }

    function spawnParticle(initial: boolean): Particle {
      const isGlyph = Math.random() < 0.22;
      const originX = width * (0.54 + Math.random() * 0.34);
      const originY = initial
        ? Math.random() * height
        : height * (0.35 + Math.random() * 0.55);

      return {
        x: originX,
        y: originY,
        vx: (Math.random() - 0.5) * 1.4 - 0.3,
        vy: -(0.7 + Math.random() * 1.9),
        size: isGlyph ? 11 : 1.5 + Math.random() * 2.5,
        alpha: 0.45 + Math.random() * 0.55,
        life: 0,
        maxLife: 90 + Math.random() * 120,
        isGlyph,
        glyph: CODE_GLYPHS[Math.floor(Math.random() * CODE_GLYPHS.length)],
        color: Math.random() < 0.3 ? "#C2FA63" : "#FF5A1F",
      };
    }

    function handleMouseMove(e: MouseEvent) {
      pointerX = e.clientX / Math.max(1, width);
      pointerY = e.clientY / Math.max(1, height);
      const stageEl = stageRef.current;
      if (stageEl && width >= 1024) {
        const tx = (pointerX - 0.5) * -14;
        const ty = (pointerY - 0.5) * -8;
        stageEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
    }

    resize();
    const particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () =>
      spawnParticle(true)
    );

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);

    function tick() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + (pointerX - 0.65) * 0.6;
        p.y += p.vy;
        p.life++;

        const fade = 1 - p.life / p.maxLife;
        if (fade <= 0 || p.y < -20) {
          particles[i] = spawnParticle(false);
          continue;
        }

        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.color;
        if (p.isGlyph) {
          ctx.font = `600 ${p.size}px "Source Code Pro", monospace`;
          ctx.fillText(p.glyph, p.x, p.y);
        } else {
          ctx.fillRect(p.x, p.y, p.size, p.size * 2.2);
        }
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
      {/* Atmospheric Perimeter Crimson Edge Glow & Grain */}
      <div
        className="crimson-edge-glow pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      />
      <div
        className="arena-grain pointer-events-none absolute inset-0 z-10"
        aria-hidden="true"
      />

      {/* Full-Bleed Animated Battleground Visual Layer */}
      <div
        className="pointer-events-none absolute inset-0 z-0 flex items-center justify-end"
        aria-hidden="true"
      >
        <div
          ref={stageRef}
          className="relative flex h-full w-full items-center justify-end transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:w-11/12"
        >
          <div className="relative h-full w-full">
            <div className="arena-slice relative h-full w-full overflow-hidden">
              <Image
                src="/images/hero-arena.png"
                alt="Two futuristic cyber-samurai developers clashing with glowing molten-orange and volt-lime syntax blades in a dark obsidian arena"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 92vw"
                className="blade-pulse object-cover object-center"
              />
              {/* Scrim so left-anchored display typography stays crisp */}
              <div className="hero-scrim absolute inset-0" />
            </div>

            {/* Corner-Bracket Reticles (Top-Right & Bottom-Right of stage) */}
            <span className="hidden md:block absolute top-24 right-8 size-6 border-t border-r border-primary/70" />
            <span className="hidden md:block absolute bottom-20 right-8 size-6 border-b border-r border-volt/70" />
          </div>
        </div>

        {/* Live Ember Sparks & Syntax Projectiles Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-20 h-full w-full"
        />
      </div>

      {/* Main Hero Arena: Open Center/Right Stage + Corner-Anchored Battle Cry */}
      <div className="relative z-30 flex flex-1 items-end lg:items-center">
        <div className="mx-auto w-full max-w-[1440px] px-6 py-16 lg:px-10">
          <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            {/* Left-Anchored Battle Typography */}
            <div className="relative lg:col-span-6">
              {/* Corner-Bracket Reticle framing the headline block */}
              <span
                className="hidden sm:block absolute -top-4 -left-4 size-4 border-t border-l border-volt"
                aria-hidden="true"
              />

              <div className="flex flex-col items-start gap-4">
                {/* Inverted Micro-Label with Live Daily Quest Countdown */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span
                    role="status"
                    className="inline-flex items-center gap-1 rounded-none bg-volt px-2 py-1 font-mono text-xs font-semibold uppercase tracking-[1.5px] text-on-volt"
                  >
                    <Flame className="size-3.5" aria-hidden="true" />
                    <span>{"DAILY QUEST // LIVE"}</span>
                  </span>
                  <span className="font-mono text-[13px] font-medium uppercase tracking-[0.5px] text-primary tabular-nums">
                    {formatCountdown(remainingSeconds)}
                  </span>
                </div>

                {/* Monumental Display Headline */}
                <h1 className="font-display text-[44px] font-extrabold uppercase leading-[0.95] tracking-[-0.5px] text-on-surface text-balance sm:text-[64px] md:text-[84px] md:leading-[80px] md:tracking-[-1.5px]">
                  Your Rivals Already Shipped{" "}
                  <span className="text-volt">Today.</span>
                </h1>

                {/* Concise Peer-Challenge Motivation Copy */}
                <p className="max-w-prose font-sans text-lg font-medium leading-7 tracking-[0.25px] text-on-surface-muted text-pretty sm:text-[20px]">
                  Code is your weapon. Step into the daily duel, outbuild live
                  competitors in real time, and keep your streak burning before
                  the clock hits zero.
                </p>
              </div>
            </div>

            {/* Open Center/Right Stage reserved purely for the animated cyber-samurai duel */}
            <div className="hidden lg:block lg:col-span-6" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Bottom Perimeter Telemetry Strip */}
      <footer className="relative z-30 w-full border-t border-outline-variant/60 bg-surface/80 backdrop-blur-[2px]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4 lg:px-10">
          <div className="flex flex-wrap items-center gap-6 md:gap-8">
            <div className="flex items-center gap-2">
              <span
                role="status"
                aria-label="Live duels active"
                className="inline-block size-2 rounded-full bg-success"
              />
              <span className="font-mono text-[13px] font-medium uppercase tracking-[0.5px] text-on-surface tabular-nums">
                1,428 LIVE DUELS
              </span>
            </div>

            <span className="font-mono text-[13px] font-medium uppercase tracking-[0.5px] text-on-surface-muted tabular-nums">
              DAILY TASK BONUS:{" "}
              <span className="text-primary">+250 XP</span>
            </span>

            <span className="hidden font-mono text-[13px] font-medium uppercase tracking-[0.5px] text-on-surface-muted sm:inline">
              {"WEAPONS: TS // RUST // PYTHON // GO"}
            </span>
          </div>

          <span className="font-mono text-xs font-semibold uppercase tracking-[1.5px] text-on-surface-muted tabular-nums">
            {"SEASON 04 // ARENA SECTOR 09"}
          </span>
        </div>
      </footer>
    </section>
  );
}
