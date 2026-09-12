"use client";

import { motion } from "framer-motion";
import { BadgeCheck, Copy, Gift, Link2, Share2, Users } from "lucide-react";
import { FadeIn } from "@/components/fade-in";
import { Button } from "@/components/ui/button";

const tiers = [
  { level: "Tier 1", pct: "10%", color: "text-sky-500 bg-sky-500/10" },
  { level: "Tier 2", pct: "5%", color: "text-brand bg-brand/10" },
  { level: "Tier 3", pct: "2.5%", color: "text-violet-500 bg-violet-500/10" },
];

export function Referral() {
  return (
    <section id="referrals" className="relative overflow-hidden border-y border-line bg-soft/40 py-16 sm:py-24 dark:bg-white/[0.015]">
      <div className="pointer-events-none absolute -right-32 -top-24 size-96 rounded-full bg-brand/10 blur-3xl" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <FadeIn>
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-violet-500">
            <Gift className="size-3.5" /> Earn more
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Get paid for every friend you invite
          </h2>
          <p className="mt-4 text-base leading-relaxed text-ink-2">
            Share your referral link. When your friend starts earning, you earn a lifetime
            commission on every task they solve — up to 3 levels deep.
          </p>

          <div className="mt-8 grid gap-3">
            {tiers.map((t, i) => (
              <motion.div
                key={t.level}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                className="flex items-center justify-between rounded-2xl border border-line bg-surface px-5 py-4"
              >
                <span className="inline-flex items-center gap-3">
                  <span className={`grid size-9 place-items-center rounded-xl ${t.color}`}>
                    <Users className="size-4" />
                  </span>
                  <span className="text-sm font-bold text-ink">{t.level}</span>
                </span>
                <span className="text-lg font-extrabold text-gradient">{t.pct} commission</span>
              </motion.div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-line bg-surface p-4">
            <p className="px-1 pb-2 text-xs font-bold uppercase tracking-wider text-ink-3">
              Your referral link
            </p>
            <div className="flex items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-soft px-3 py-2.5">
                <Link2 className="size-4 shrink-0 text-brand" />
                <span className="truncate font-mono text-xs text-ink-2">
                  captask.io/r/riya_demo
                </span>
              </div>
              <Button size="icon" aria-label="Copy link" onClick={() => {}}>
                <Copy className="size-4" />
              </Button>
              <Button size="icon" variant="secondary" aria-label="Share link">
                <Share2 className="size-4" />
              </Button>
            </div>
          </div>
        </FadeIn>

        {/* visual card */}
        <FadeIn delay={0.15} className="relative">
          <div className="pointer-events-none absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-violet-500/15 via-transparent to-brand/15 blur-2xl" />
          <div className="glass relative rounded-3xl p-6 shadow-pop">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                  Referral earnings
                </p>
                <p className="mt-1 text-3xl font-extrabold tracking-tight text-ink">$84.60</p>
              </div>
              <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-brand text-white shadow-glow">
                <Gift className="size-6" />
              </span>
            </div>

            <div className="mt-6 space-y-3">
              {[
                { name: "Sadia R.", lvl: "Direct · Tier 1", amt: "$12.40", solved: 320, pct: 10 },
                { name: "Noman K.", lvl: "Invited · Tier 2", amt: "$6.15", solved: 180, pct: 5 },
                { name: "Fahim A.", lvl: "Invited · Tier 3", amt: "$3.80", solved: 95, pct: 2.5 },
              ].map((row) => (
                <div
                  key={row.name}
                  className="rounded-2xl border border-line bg-white/40 p-4 dark:bg-white/[0.04]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand to-violet-500 text-xs font-bold text-white">
                        {row.name.split(" ").map((x) => x[0]).join("")}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">{row.name}</p>
                        <p className="text-[11px] text-ink-3">{row.lvl}</p>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-success">{row.amt}</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-soft">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${row.pct * 6}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.9, delay: 0.2 }}
                      className="h-full rounded-full bg-gradient-to-r from-brand to-violet-500"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm font-bold text-success">
              <BadgeCheck className="size-4" /> Lifetime commission — they earn, you earn
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}