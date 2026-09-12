"use client";

import { motion } from "framer-motion";
import {
  Timer,
  Globe2,
  WifiOff,
  Zap,
  Wallet,
  GraduationCap,
  Gauge,
  ShieldCheck,
  Headphones,
} from "lucide-react";
import { FadeIn } from "@/components/fade-in";

const features = [
  {
    icon: Timer,
    title: "2-second tasks",
    desc: "Tasks that take seconds, not hours. Solve on coffee breaks, commutes, or between meetings.",
    tint: "bg-brand/10 text-brand",
    ring: "hover:border-brand/30",
  },
  {
    icon: Gauge,
    title: "Real-time tracking",
    desc: "Every solve updates your balance instantly. Watch your accuracy and streak grow live.",
    tint: "bg-violet-500/10 text-violet-500",
    ring: "hover:border-violet-400/40",
  },
  {
    icon: Wallet,
    title: "Instant withdrawals",
    desc: "Crypto payouts processed automatically — no minimum waiting games, no hidden fees.",
    tint: "bg-success/10 text-success",
    ring: "hover:border-success/30",
  },
  {
    icon: Globe2,
    title: "Work from anywhere",
    desc: "Desktop, mobile, or tablet — Captask works wherever you do. Your progress stays synced.",
    tint: "bg-sky-500/10 text-sky-500",
    ring: "hover:border-sky-400/40",
  },
  {
    icon: GraduationCap,
    title: "No skills required",
    desc: "If you can read a label and click a tile, you can earn. We train you in under a minute.",
    tint: "bg-warning/10 text-warning",
    ring: "hover:border-warning/40",
  },
  {
    icon: ShieldCheck,
    title: "Safe & verified",
    desc: "KYC-free, privacy-first, and protected by industry-grade anti-fraud systems.",
    tint: "bg-emerald-500/10 text-emerald-500",
    ring: "hover:border-emerald-400/40",
  },
];

const extra = [
  { icon: Zap, title: "Lowest latency", desc: "Tasks delivered in under 100ms." },
  { icon: Headphones, title: "24/7 support", desc: "Real humans, any timezone." },
  { icon: WifiOff, title: "Offline friendly", desc: "Progress saves when you reconnect." },
];

export function Features() {
  return (
    <section id="features" className="relative border-y border-line bg-soft/40 py-16 sm:py-24 dark:bg-white/[0.015]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand">
            Why Captask
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Everything you need to{" "}
            <span className="text-gradient">earn with ease</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-2">
            We stripped away the clutter of legacy captcha sites and rebuilt the experience
            from zero — clean, fast, and genuinely pleasant to use.
          </p>
        </FadeIn>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.08 }}
              whileHover={{ y: -4 }}
              className={`group rounded-3xl border border-line bg-surface p-6 shadow-sm transition-all duration-300 hover:shadow-card ${f.ring}`}
            >
              <div className="flex items-center gap-4">
                <span className={`grid size-12 shrink-0 place-items-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${f.tint}`}>
                  <f.icon className="size-6" />
                </span>
                <h3 className="text-lg font-bold text-ink">{f.title}</h3>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink-2">{f.desc}</p>
            </motion.div>
          ))}
        </div>

        <FadeIn className="mt-10">
          <div className="grid gap-4 rounded-3xl border border-line bg-surface p-6 sm:grid-cols-3 sm:p-8">
            {extra.map((e) => (
              <div key={e.title} className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-soft text-brand">
                  <e.icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{e.title}</p>
                  <p className="text-xs text-ink-3">{e.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
