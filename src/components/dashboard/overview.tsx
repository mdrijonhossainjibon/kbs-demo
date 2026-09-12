"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowUpRight,
  BadgeCheck,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Coins,
  Copy,
  Gauge,
  Gift,
  ShieldCheck,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  Wallet,
  Zap,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/stat-card";
import { WeeklyChart } from "@/components/dashboard/weekly-chart";
import { AccuracyRing } from "@/components/dashboard/accuracy-ring";
import { WEEK_EARNINGS, TASK_QUEUE, profile } from "@/lib/dashboard-data";
import { useState } from "react";
import { useToast } from "@/components/ui/toast";

export function Overview({ onNavigate }: { onNavigate: (s: "tasks" | "wallet" | "referrals" | "settings") => void }) {
  const { push } = useToast();
  const weekTotal = WEEK_EARNINGS.reduce((a, b) => a + b.amount, 0);
  const weekTasks = WEEK_EARNINGS.reduce((a, b) => a + b.tasks, 0);

  return (
    <div className="space-y-6">
      {/* header row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Overview</h1>
          <p className="mt-1 text-sm text-ink-2">Here&apos;s your earning pulse today.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onNavigate("wallet")}
          >
            <ArrowDownToLine className="size-4 text-success" /> Withdraw
          </Button>
          <Link href="/work">
            <Button size="sm">
              <Zap className="size-4" /> Start working
            </Button>
          </Link>
        </div>
      </div>

      {/* wallet + stats row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* wallet card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative overflow-hidden rounded-[1.4rem] bg-gradient-to-br from-[#101b3f] via-[#12275f] to-[#2b1d6b] p-6 text-white shadow-pop lg:col-span-1"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand/40 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-40 rounded-full bg-violet-400/25 blur-2xl" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur">
                <Wallet className="size-3" /> Available balance
              </span>
              <span className="grid size-8 place-items-center rounded-xl bg-white/10 backdrop-blur">
                <Coins className="size-4 text-warning" />
              </span>
            </div>
            <p className="mt-4 text-4xl font-extrabold tracking-tight">$46.82</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-white/60">
              <TrendingUp className="size-3.5 text-success" /> +$11.20 today
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                { l: "Pending", v: "$3.40" },
                { l: "Withdrawn", v: "$1,240" },
                { l: "Lifetime", v: "$1,290" },
              ].map((s) => (
                <div key={s.l} className="rounded-xl bg-white/[0.08] px-2.5 py-2 text-center backdrop-blur">
                  <p className="text-sm font-extrabold">{s.v}</p>
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-white/55">{s.l}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex gap-2">
              <Button
                size="sm"
                className="flex-1 bg-white text-brand shadow-lg hover:bg-white/90"
                onClick={() => onNavigate("wallet")}
              >
                <ArrowDownToLine className="size-4" /> Withdraw
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="flex-1 border border-white/20 bg-white/10 text-white hover:bg-white/20"
                onClick={() => onNavigate("wallet")}
              >
                Top up details
              </Button>
            </div>
          </div>
        </motion.div>

        {/* stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }}>
            <StatCard
              label="Today's earnings"
              value="$11.20"
              delta={24}
              deltaLabel="vs yesterday"
              icon={Wallet}
              iconClass="bg-success/10 text-success"
              loading={false}
            />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
            <StatCard
              label="Tasks today"
              value="1,284"
              delta={18}
              deltaLabel="vs yesterday"
              icon={Target}
              iconClass="bg-brand/10 text-brand"
            />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}>
            <StatCard
              label="Accuracy"
              value="98.6%"
              delta={1.2}
              deltaLabel="this week"
              icon={BadgeCheck}
              iconClass="bg-violet-500/10 text-violet-500"
            />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
            <StatCard
              label="Streak"
              value="16 days"
              icon={Timer}
              iconClass="bg-warning/10 text-warning"
            />
          </motion.div>
        </div>
      </div>

      {/* weekly + performance */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="lg:col-span-2"
        >
          <Card className="p-5">
            <CardHeader
              title="Weekly earnings"
              subtitle="Your last 7 days of solving."
              action={
                <Badge tone="success" dot>
                  ${weekTotal.toFixed(2)} total
                </Badge>
              }
            />
            <div className="mt-6">
              <WeeklyChart data={WEEK_EARNINGS} height={190} />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
              <p className="text-xs text-ink-3">
                <span className="font-bold text-ink">{weekTasks.toLocaleString()}</span> tasks solved this week
              </p>
              <button className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                View report <ChevronRight className="size-3.5" />
              </button>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card className="flex h-full flex-col items-center justify-center p-5 text-center">
            <AccuracyRing value={98} />
            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl bg-soft p-3 text-center">
                <p className="flex items-center justify-center gap-1 text-sm font-extrabold text-ink">
                  <Gauge className="size-3.5 text-brand" /> 4.8s
                </p>
                <p className="text-[10px] font-semibold text-ink-3">Avg solve</p>
              </div>
              <div className="rounded-xl bg-soft p-3 text-center">
                <p className="flex items-center justify-center gap-1 text-sm font-extrabold text-ink">
                  <Zap className="size-3.5 text-warning" /> 2,400/h
                </p>
                <p className="text-[10px] font-semibold text-ink-3">Top speed</p>
              </div>
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-success/10 px-3 py-2 text-[11px] font-bold text-success">
              <Trophy className="size-3.5" /> Top 3% solver this week
            </p>
          </Card>
        </motion.div>
      </div>

      {/* tasks queue + activity */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader
              title="Task queue"
              subtitle="High-paying tasks ready now."
              action={
                <button
                  onClick={() => onNavigate("tasks")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                >
                  View all <ChevronRight className="size-3.5" />
                </button>
              }
            />
            <div className="mt-2 grid gap-3 p-4 sm:grid-cols-2">
              {TASK_QUEUE.slice(0, 4).map((t, i) => (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.06 }}
                  className="group rounded-2xl border border-line bg-canvas/40 p-4 transition-all duration-200 hover:border-brand/30 hover:bg-surface hover:shadow-soft dark:bg-white/[0.02]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-9 place-items-center rounded-xl bg-brand/10 text-brand">
                        <TaskIcon type={t.type} />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">{t.name}</p>
                        <p className="text-[11px] text-ink-3">{t.eta} avg · {t.difficulty}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-lg font-extrabold text-success">${t.reward.toFixed(2)}</p>
                      <p className="text-[10px] font-semibold text-ink-3">per task</p>
                    </div>
                    {t.href ? (
                      <Link href={t.href}>
                        <Button size="sm" className="group-hover:shadow-glow">
                          Solve <ChevronRight className="size-3.5" />
                        </Button>
                      </Link>
                    ) : (
                      <button
                        onClick={() => push({ title: "Queue opened", desc: `${t.name} — ${t.remaining} tasks remaining.`, tone: "success" })}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand/10 px-3 py-2 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                      >
                        Queue up <ChevronRight className="size-3.5" />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </Card>
        </div>

        {/* daily goal / mini activity */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Daily goal</p>
              <Badge tone="warning">In progress</Badge>
            </div>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">$11.20</p>
            <p className="text-xs text-ink-3">of $15.00 goal · 75%</p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-soft">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "75%" }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-brand to-violet-500"
              />
            </div>
            <div className="mt-4 flex items-center justify-between text-[11px] font-semibold text-ink-2">
              <span className="inline-flex items-center gap-1">
                <Clock3 className="size-3.5 text-ink-3" /> Est. 25 min more
              </span>
              <span className="inline-flex items-center gap-1 text-success">
                <CheckCircle2 className="size-3.5" /> On track
              </span>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-ink">Level progress</p>
              <Badge tone="brand">{profile.level}</Badge>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Brain className="size-8 text-brand" />
              <div className="flex-1">
                <div className="h-2 overflow-hidden rounded-full bg-soft">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: "72%" }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-gradient-to-r from-warning to-orange-500"
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-ink-3">
                  <span>Gold · Lv7</span>
                  <span>1,240 XP to Platinum</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden border-brand/20 bg-gradient-to-br from-brand/10 to-violet-500/10 p-5">
            <div className="flex items-center gap-2 text-brand">
              <Gift className="size-4" />
              <p className="text-sm font-bold text-ink">Invite friends, earn 10%</p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
              You&apos;re <span className="font-bold text-ink">3 invites</span> away from a $5 bonus.
            </p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="flex-1" onClick={() => onNavigate("referrals")}>
                Invite now
              </Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => push({ title: "Link copied", desc: profile.referralCode, tone: "info" })}>
                <Copy className="size-3.5" /> Copy link
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function TaskIcon({ type }: { type: "captcha" | "data" | "text" }) {
  if (type === "data") return <Brain className="size-4" />;
  if (type === "text") return <Coins className="size-4" />;
  return <ShieldCheck className="size-4" />;
}