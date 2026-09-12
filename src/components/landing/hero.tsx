"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Bolt,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function useCountUp(target: number, duration = 1.8) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

const liveWorkers = [
  { name: "R", amt: "$0.18", time: "12s" },
  { name: "T", amt: "$0.42", time: "31s" },
  { name: "M", amt: "$0.09", time: "7s" },
  { name: "K", amt: "$0.65", time: "1m" },
  { name: "S", amt: "$0.24", time: "22s" },
  { name: "P", amt: "$0.11", time: "5s" },
];

export function Hero() {
  const online = useCountUp(2317);
  const solvedToday = useCountUp(412880);

  return (
    <section className="relative overflow-hidden">
      {/* background glow orbs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand/25 via-sky-400/15 to-violet-500/25 blur-3xl dark:from-brand/20 dark:via-sky-500/10 dark:to-violet-500/20" />
        <div className="absolute -left-32 top-40 size-80 animate-float-slow rounded-full bg-brand/10 blur-3xl dark:bg-brand/15" />
        <div className="absolute -right-32 bottom-10 size-80 animate-float-slower rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/15" />
      </div>

      {/* subtle grid */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.035] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(var(--ink) 1px, transparent 1px), linear-gradient(90deg, var(--ink) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 60%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, black 60%, transparent 100%)",
        }}
      />

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          {/* ── copy ── */}
          <div className="text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-2 shadow-sm"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              {online.toLocaleString()} workers online now
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06 }}
              className="mt-6 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]"
            >
              Turn spare minutes
              <br />
              into <span className="text-gradient">real rewards</span>.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-ink-2 sm:text-lg lg:mx-0"
            >
              Captask is the cleanest way to earn online. Solve a simple task, get paid —
              no skills required, no limits, no waiting. Withdraw to crypto anytime.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18 }}
              className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
            >
              <Link href="/login" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  Start earning free
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link href="#deals" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  <PlayIcon /> Watch how it works
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs font-semibold text-ink-3 lg:justify-start"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-success" /> No credit card
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-success" /> Instant payouts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-success" /> Free to start
              </span>
            </motion.div>
          </div>

          {/* ── hero visual ── */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] bg-gradient-to-tr from-brand/20 via-transparent to-violet-500/20 blur-2xl" />

            {/* earnings card */}
            <div className="glass rounded-3xl p-5 shadow-pop">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-brand to-violet-500 text-white shadow-glow">
                    <Wallet className="size-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                      Today&apos;s earnings
                    </p>
                    <p className="text-xl font-extrabold tracking-tight text-ink">$18.42</p>
                  </div>
                </div>
                <Badge tone="success" dot className="bg-success/10">
                  Live
                </Badge>
              </div>

              {/* sparkline */}
              <div className="mt-5 h-24">
                <SparklineChart />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { l: "Tasks", v: "1,240", icon: Zap },
                  { l: "Accuracy", v: "98.6%", icon: BadgeCheck },
                  { l: "Payout", v: "$0.60", icon: Bolt },
                ].map((s) => (
                  <div
                    key={s.l}
                    className="rounded-2xl bg-white/40 px-2 py-3 text-center ring-1 ring-white/50 dark:bg-white/[0.04] dark:ring-white/10"
                  >
                    <s.icon className="mx-auto size-4 text-brand" />
                    <p className="mt-1.5 text-sm font-extrabold text-ink">{s.v}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-3">{s.l}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* floating payment card */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-4 -top-6 rounded-2xl bg-surface p-3.5 shadow-pop ring-1 ring-line sm:-left-10"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-success/15 text-success">
                  <Banknote className="size-[18px]" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold text-ink-3">Withdrawal sent</p>
                  <p className="text-sm font-extrabold text-ink">+$24.80</p>
                </div>
              </div>
            </motion.div>

            {/* floating solved badge */}
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
              className="absolute -bottom-5 -right-2 rounded-2xl bg-surface px-4 py-3 shadow-pop ring-1 ring-line sm:-right-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-brand/15 text-brand">
                  <TrendingUp className="size-[18px]" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold text-ink-3">Solved today</p>
                  <p className="text-sm font-extrabold text-ink">{solvedToday.toLocaleString()}</p>
                </div>
              </div>
            </motion.div>

            {/* live activity mini-list */}
            <div className="absolute -right-4 top-16 hidden w-44 rounded-2xl bg-surface/90 p-3 shadow-pop ring-1 ring-line backdrop-blur-xl sm:block">
              <p className="px-1 pb-2 text-[10px] font-bold uppercase tracking-wider text-ink-3">
                <span className="mr-1 inline-block size-1.5 rounded-full bg-success align-middle animate-live" />
                Live payouts
              </p>
              <div className="space-y-2 overflow-hidden">
                {[...liveWorkers, ...liveWorkers].map((w, i) => (
                  <div key={i} className="flex items-center gap-2 px-1">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand/80 to-violet-500 text-[10px] font-bold text-white">
                      {w.name}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold text-ink">{w.name} solved</p>
                      <p className="text-[9px] text-ink-3">{w.time} ago</p>
                    </div>
                    <span className="text-[11px] font-extrabold text-success">{w.amt}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ── social proof strip ── */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mt-16 rounded-3xl border border-line bg-surface/60 px-6 py-5 backdrop-blur-xl sm:mt-20"
        >
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="inline-flex items-center gap-2 text-sm font-bold text-ink">
              <Sparkles className="size-4 text-warning" />
              Trusted by 250,000+ solvers worldwide
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-lg font-extrabold tracking-tight text-ink-3">
              <span>Stripe</span>
              <span>Coinbase</span>
              <span>Binance</span>
              <span>OpenAI</span>
              <span>Cloudflare</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z" />
    </svg>
  );
}

function SparklineChart() {
  const points =
    "0,78 24,64 48,70 72,48 96,55 120,38 144,44 168,22 192,30 216,12 240,20 264,6";
  return (
    <svg viewBox="0 0 264 84" preserveAspectRatio="none" className="h-full w-full">
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="spark-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#6d5aed" />
        </linearGradient>
      </defs>
      <polygon points={`0,84 ${points} 264,84`} fill="url(#spark-fill)" />
      <polyline
        points={points}
        fill="none"
        stroke="url(#spark-stroke)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="264" cy="6" r="4" fill="#2563eb" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
