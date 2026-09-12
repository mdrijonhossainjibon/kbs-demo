"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Dog,
  FileText,
  KeyRound,
  MapPin,
  ShieldCheck,
  Shapes,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/fade-in";

const tasks = [
  {
    icon: Shapes,
    name: "KB-S Square Net",
    type: "captcha",
    reward: "$0.60",
    eta: "30s",
    tag: "Most popular",
    tagTone: "brand" as const,
    desc: "Select all tiles that match the target label.",
  },
  {
    icon: MapPin,
    name: "Street Sign Check",
    type: "data",
    reward: "$0.28",
    eta: "45s",
    tag: "New",
    tagTone: "success" as const,
    desc: "Verify street signs against uploaded photos.",
  },
  {
    icon: Dog,
    name: "Image Tagging",
    type: "data",
    reward: "$0.19",
    eta: "20s",
    tag: "Easy",
    tagTone: "violet" as const,
    desc: "Label objects in short image sets.",
  },
  {
    icon: FileText,
    name: "Text Transcription",
    type: "text",
    reward: "$0.24",
    eta: "60s",
    tag: "",
    tagTone: "neutral" as const,
    desc: "Read short text and type what you see.",
  },
];

export function Deals() {
  return (
    <section id="deals" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <FadeIn className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-success/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-success">
            <CircleStacks /> Live task queue
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Pick a task. <span className="text-gradient">Get paid.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-2">
            Plenty of work, always available. Switch anytime between captcha, data,
            and text tasks.
          </p>
        </div>
        <Badge tone="success" dot className="text-xs">
          12,480 tasks in queue
        </Badge>
      </FadeIn>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {tasks.map((t, i) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: (i % 2) * 0.08 }}
            whileHover={{ y: -3 }}
            className="group relative overflow-hidden rounded-3xl border border-line bg-surface p-6 transition-shadow duration-300 hover:shadow-card"
          >
            {t.tag && (
              <Badge tone={t.tagTone} className="absolute right-5 top-5">
                {t.tag}
              </Badge>
            )}
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-soft text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                <t.icon className="size-6" />
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-ink">{t.name}</h3>
                <p className="mt-1 text-sm text-ink-3">{t.desc}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-3">Reward</p>
                  <p className="text-sm font-extrabold text-success">{t.reward}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-3">Avg time</p>
                  <p className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2">
                    <CalendarClock className="size-3.5" /> {t.eta}
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center gap-1 rounded-xl bg-brand/10 px-3.5 py-2 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
              >
                Start <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </motion.div>
        ))}
      </div>

      <FadeIn className="mt-8 text-center">
        <Link href="/login">
          <Badge tone="neutral" className="cursor-pointer gap-2 px-5 py-2.5 text-sm transition hover:text-brand">
            <KeyRound className="size-4" /> Open the full task marketplace <ArrowRight className="size-3.5" />
          </Badge>
        </Link>
      </FadeIn>
    </section>
  );
}

function CircleStacks() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="4" cy="6" r="2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="4" r="2" fill="currentColor" stroke="none" />
      <circle cx="20" cy="6" r="2" fill="currentColor" stroke="none" />
      <circle cx="4" cy="14" r="2" fill="currentColor" stroke="none" opacity="0.5" />
      <circle cx="12" cy="16" r="2" fill="currentColor" stroke="none" opacity="0.5" />
      <circle cx="20" cy="14" r="2" fill="currentColor" stroke="none" opacity="0.5" />
      <path d="M4 6v6l8 4 8-4V6l-8-4-8 4Z" strokeLinejoin="round" />
    </svg>
  );
}