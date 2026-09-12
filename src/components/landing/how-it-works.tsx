"use client";

import { motion } from "framer-motion";
import { UserPlus, ListChecks, Wallet2, Rocket } from "lucide-react";
import { FadeIn } from "@/components/fade-in";

const steps = [
  {
    icon: UserPlus,
    step: "01",
    title: "Create free account",
    desc: "Sign up in seconds. No KYC, no deposit, no credit card.",
  },
  {
    icon: ListChecks,
    step: "02",
    title: "Solve micro-tasks",
    desc: "Pick from captcha, data, or text tasks. Each pays instantly.",
  },
  {
    icon: Wallet2,
    step: "03",
    title: "Watch balance grow",
    desc: "Live stats show every solve. Your accuracy builds your rate.",
  },
  {
    icon: Rocket,
    step: "04",
    title: "Withdraw to crypto",
    desc: "Cash out anytime to your wallet. Payouts land in minutes.",
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <FadeIn className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center rounded-full bg-soft px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-ink-2">
          How it works
        </span>
        <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Earning is <span className="text-gradient">this simple</span>
        </h2>
      </FadeIn>

      <div className="relative mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-line-strong to-transparent lg:block" />
        {steps.map((s, i) => (
          <motion.div
            key={s.step}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="relative text-center"
          >
            <div className="relative z-10 mx-auto grid size-14 place-items-center rounded-2xl border border-line bg-surface text-brand shadow-soft">
              <s.icon className="size-6" />
            </div>
            <span className="mt-4 block text-[11px] font-extrabold tracking-[0.2em] text-ink-3">
              STEP {s.step}
            </span>
            <h3 className="mt-1.5 text-base font-bold text-ink">{s.title}</h3>
            <p className="mx-auto mt-2 max-w-[15rem] text-sm leading-relaxed text-ink-2">
              {s.desc}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}