"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Copy,
  Gift,
  Lightbulb,
  Link2,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { profile } from "@/lib/dashboard-data";
import { useToast } from "@/components/ui/toast";

const referralRows = [
  { name: "Sadia R.", joined: "Aug 12", earned: 12.4, tasks: 320, level: "Tier 1 · 10%" },
  { name: "Noman K.", joined: "Aug 24", earned: 6.15, tasks: 180, level: "Tier 2 · 5%" },
  { name: "Fahim A.", joined: "Sep 01", earned: 3.8, tasks: 95, level: "Tier 3 · 2.5%" },
  { name: "Mehjabin T.", joined: "Sep 03", earned: 1.2, tasks: 28, level: "Tier 1 · 10%" },
];

export function Referrals() {
  const { push } = useToast();
  const [copied, setCopied] = useState(false);

  const copy = () => {
    setCopied(true);
    push({ title: "Link copied!", desc: "Share it and earn 10% lifetime commission.", tone: "success" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Referral program</h1>
        <p className="mt-1 text-sm text-ink-2">Earn commission from your friends&apos; work — up to 3 levels deep.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[1.4rem] bg-gradient-to-br from-[#101b3f] via-[#12275f] to-[#2b1d6b] p-6 text-white shadow-pop"
        >
          <div className="pointer-events-none absolute -right-14 -top-14 size-44 rounded-full bg-violet-400/30 blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur">
              <Gift className="size-3" /> Total referral earnings
            </span>
            <p className="mt-4 text-4xl font-extrabold tracking-tight">$84.60</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-white/60">
              <TrendingUp className="size-3.5 text-success" /> +$18.20 this month
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                { l: "Invited", v: "24" },
                { l: "Active", v: "18" },
                { l: "Payouts", v: "$84.6" },
              ].map((s) => (
                <div key={s.l} className="rounded-xl bg-white/[0.08] p-2.5 text-center backdrop-blur">
                  <p className="text-base font-extrabold">{s.v}</p>
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-white/55">{s.l}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-1.5 text-center">
              {[
                { l: "T1", v: "10%", c: "text-sky-300" },
                { l: "T2", v: "5%", c: "text-brand-strong" },
                { l: "T3", v: "2.5%", c: "text-violet-300" },
              ].map((t) => (
                <div key={t.l} className="rounded-xl bg-white/[0.07] py-2">
                  <p className={`text-sm font-extrabold ${t.c}`}>{t.v}</p>
                  <p className="text-[9px] font-bold text-white/50">{t.l} commission</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* share card */}
        <Card className="p-5 lg:col-span-2">
          <CardHeader
            title="Your referral link"
            subtitle="When they earn, you earn. Lifetime."
            action={<Badge tone="brand"><Sparkles className="size-3" /> 3 away from $5 bonus</Badge>}
          />

          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-2 rounded-2xl border border-dashed border-line-strong bg-canvas/60 p-3 dark:bg-white/[0.02]">
              <Link2 className="size-4 shrink-0 text-brand" />
              <code className="flex-1 truncate font-mono text-sm text-ink-2">
                {`https://captask.io/r/${profile.referralCode.toLowerCase()}`}
              </code>
              <Button size="sm" onClick={copy}>
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { icon: Share2, label: "Share on WhatsApp", action: () => push({ title: "Opening WhatsApp…", tone: "info" }) },
                { icon: Users, label: "Invite via Telegram", action: () => push({ title: "Opening Telegram…", tone: "info" }) },
              ].map((s) => (
                <Button key={s.label} variant="outline" onClick={s.action}>
                  <s.icon className="size-4" /> {s.label}
                </Button>
              ))}
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-soft p-4 text-sm leading-relaxed text-ink-2">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" />
              <span>
                <span className="font-bold text-ink">Pro tip:</span> Active solvers earn more than their own
                tasks — invite people who solve consistently and the commission compounds.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* referrals table */}
      <Card>
        <CardHeader
          title="Your referrals"
          subtitle="18 active solvers are earning for you."
          action={<Badge tone="success" dot>All active</Badge>}
        />
        <div className="mt-2 overflow-x-auto px-2 pb-3">
          <table className="w-full min-w-[560px] border-separate border-spacing-y-1.5 text-left">
            <thead>
              <tr className="text-[10px] font-bold uppercase tracking-widest text-ink-3">
                <th className="px-3 py-2">Solver</th>
                <th className="px-3 py-2">Tier</th>
                <th className="px-3 py-2">Tasks</th>
                <th className="px-3 py-2">Joined</th>
                <th className="px-3 py-2 text-right">Earned for you</th>
              </tr>
            </thead>
            <tbody>
              {referralRows.map((r) => (
                <tr key={r.name}>
                  <td className="rounded-l-xl bg-canvas/60 px-3 py-3 dark:bg-white/[0.02]">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand to-violet-500 text-xs font-bold text-white">
                        {r.name.split(" ").map((x) => x[0]).join("")}
                      </span>
                      <span className="text-sm font-bold text-ink">{r.name}</span>
                    </div>
                  </td>
                  <td className="bg-canvas/60 px-3 py-3 dark:bg-white/[0.02]">
                    <Badge tone="neutral">{r.level}</Badge>
                  </td>
                  <td className="bg-canvas/60 px-3 py-3 text-sm font-semibold text-ink-2 dark:bg-white/[0.02]">
                    {r.tasks.toLocaleString()}
                  </td>
                  <td className="bg-canvas/60 px-3 py-3 text-xs font-semibold text-ink-3 dark:bg-white/[0.02]">
                    {r.joined}
                  </td>
                  <td className="rounded-r-xl bg-canvas/60 px-3 py-3 text-right text-sm font-extrabold text-success dark:bg-white/[0.02]">
                    +${r.earned.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}