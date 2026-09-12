"use client";

import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { FadeIn } from "@/components/fade-in";

const testimonials = [
  {
    name: "Ayesha K.",
    role: "Student · Dhaka, BD",
    text: "I solve tasks during my commute to university. It genuinely adds up — I've covered my data bills for months now. The app feels so much cleaner than anything I've tried before.",
    avatar: "AK",
    grad: "from-brand to-violet-500",
    stat: "+$312 this month",
  },
  {
    name: "Miguel R.",
    role: "Freelancer · Bogotá, CO",
    text: "Switching to Captask was night and day. No cluttered UI, no hidden rules. Payouts hit my wallet in minutes. This is how a captcha site should have always worked.",
    avatar: "MR",
    grad: "from-violet-500 to-fuchsia-500",
    stat: "+$428 this month",
  },
  {
    name: "Priya S.",
    role: "Remote worker · Mumbai, IN",
    text: "I love that I can do it on my phone while waiting anywhere. The referral program makes it sticky too — my sister and I both earn off each other now.",
    avatar: "PS",
    grad: "from-sky-500 to-brand",
    stat: "+$205 this month",
  },
];

export function Testimonials() {
  return (
    <section className="relative overflow-hidden border-y border-line bg-soft/40 py-16 sm:py-24 dark:bg-white/[0.015]">
      <div className="pointer-events-none absolute -left-24 top-1/3 size-80 rounded-full bg-brand/10 blur-3xl" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-brand">
            <Star className="size-3.5 fill-current" /> Wall of love
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Loved by thousands of <span className="text-gradient">solvers</span>
          </h2>
        </FadeIn>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="relative flex flex-col rounded-[1.4rem] border border-line bg-surface p-6 shadow-sm transition-shadow duration-300 hover:shadow-card"
            >
              <Quote className="size-6 text-brand/20" />
              <div className="mt-3 flex gap-0.5">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className="size-3.5 fill-warning text-warning" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink-2">
                “{t.text}”
              </blockquote>
              <figcaption className="mt-6 flex items-center justify-between border-t border-line pt-4">
                <div className="flex items-center gap-3">
                  <span className={`grid size-9 place-items-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${t.grad}`}>
                    {t.avatar}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{t.name}</p>
                    <p className="text-[11px] text-ink-3">{t.role}</p>
                  </div>
                </div>
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-extrabold text-success">
                  {t.stat}
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}