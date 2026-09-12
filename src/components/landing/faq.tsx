"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useState } from "react";
import { FadeIn } from "@/components/fade-in";
import { cn } from "@/lib/cn";

const faqs = [
  {
    q: "How much can I actually earn?",
    a: "Earnings scale with your speed and accuracy. Active solvers average $6–$20 per day, and top workers pass $30/day during peak task volume. Every task shows its reward before you start.",
  },
  {
    q: "When and how do I get paid?",
    a: "You can request a payout at any time once your balance reaches the minimum ($1). Withdrawals are sent automatically to your crypto wallet, usually within minutes.",
  },
  {
    q: "Do I need any experience or skills?",
    a: "None at all. If you can read a label and click matching images, you can earn. We include a short guided intro that has most workers solving confidently in under a minute.",
  },
  {
    q: "Is Captask free to join?",
    a: "Yes — 100% free. There are no deposits, no fees to start, and no hidden costs. You only ever receive money.",
  },
  {
    q: "Will Captask work on my phone?",
    a: "Absolutely. Captask is built mobile-first with an app-like experience, so you can solve tasks from any device — phone, tablet, or desktop — and your progress stays in sync.",
  },
  {
    q: "What if a task is unclear or something breaks?",
    a: "Every task includes clear instructions, and our support team is available around the clock. We also refund credit for any task that turned out to be faulty on our end.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-24">
      <FadeIn className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-warning/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-warning">
          <HelpCircle className="size-3.5" /> Help center
        </span>
        <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Questions? <span className="text-gradient">Answered.</span>
        </h2>
        <p className="mt-4 text-base text-ink-2">
          Everything you need to know before you start earning.
        </p>
      </FadeIn>

      <div className="mt-12 space-y-3">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <FadeIn key={f.q} delay={i * 0.04}>
              <div
                className={cn(
                  "overflow-hidden rounded-2xl border transition-all duration-300",
                  isOpen
                    ? "border-brand/30 bg-surface shadow-card"
                    : "border-line bg-surface/60 hover:border-line-strong",
                )}
              >
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm font-bold text-ink sm:text-[15px]">{f.q}</span>
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full bg-soft text-ink-2 transition-all duration-300",
                      isOpen && "rotate-180 bg-brand text-white",
                    )}
                  >
                    <ChevronDown className="size-4" />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: "easeInOut" }}
                    >
                      <p className="px-5 pb-5 text-sm leading-relaxed text-ink-2">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </FadeIn>
          );
        })}
      </div>
    </section>
  );
}