"use client";

import { motion } from "framer-motion";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Bitcoin,
  ChevronDown,
  Coins,
  CreditCard,
  Download,
  Landmark,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wallet as WalletIcon,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { WITHDRAWALS } from "@/lib/dashboard-data";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useToast } from "@/components/ui/toast";
import { WeeklyChart } from "@/components/dashboard/weekly-chart";
import { WEEK_EARNINGS } from "@/lib/dashboard-data";

export function Wallet() {
  const { push } = useToast();
  const [payMethod, setPayMethod] = useState("TRC-20");

  const methods = [
    { id: "TRC-20", label: "USDT-TRC20", color: "text-emerald-500 bg-emerald-500/10", icon: Coins, min: "$1" },
    { id: "ERC-20", label: "USDT-ERC20", color: "text-brand bg-brand/10", icon: Coins, min: "$5" },
    { id: "BTC", label: "Bitcoin", color: "text-warning bg-warning/10", icon: Bitcoin, min: "$5" },
    { id: "BANK", label: "Bank Transfer", color: "text-violet-500 bg-violet-500/10", icon: Landmark, min: "$10" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Wallet & payouts</h1>
        <p className="mt-1 text-sm text-ink-2">Withdraw your earnings anytime, automatically.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* balance summary */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[1.4rem] bg-gradient-to-br from-[#101b3f] via-[#12275f] to-[#2b1d6b] p-6 text-white shadow-pop"
        >
          <div className="pointer-events-none absolute -right-14 -top-14 size-44 rounded-full bg-brand/40 blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur">
              <WalletIcon className="size-3" /> Total balance
            </span>
            <p className="mt-4 text-4xl font-extrabold tracking-tight">$46.82</p>
            <p className="mt-1 text-xs text-white/60">≈ 0.000712 BTC</p>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/[0.08] p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/55">Available</p>
                <p className="mt-0.5 text-lg font-extrabold">$46.82</p>
              </div>
              <div className="rounded-xl bg-white/[0.08] p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/55">On hold</p>
                <p className="mt-0.5 text-lg font-extrabold">$3.40</p>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <Button
                className="flex-1 bg-white text-brand hover:bg-white/90"
                onClick={() => push({ title: "Withdrawal started", desc: "Choose your payout network on the right.", tone: "success" })}
              >
                <ArrowDownToLine className="size-4" /> Withdraw
              </Button>
              <Button
                variant="ghost"
                className="border border-white/20 bg-white/10 text-white hover:bg-white/20"
                onClick={() => push({ title: "Deposit instructions", desc: "Top-up using any supported network.", tone: "info" })}
              >
                <Plus className="size-4" /> Add funds
              </Button>
            </div>
          </div>
        </motion.div>

        {/* payout method selector */}
        <Card className="p-5 lg:col-span-2">
          <CardHeader title="Withdraw to" subtitle="Payouts are processed automatically within minutes." />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {methods.map((m) => {
              const active = payMethod === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setPayMethod(m.id)}
                  className={cn(
                    "flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition-all duration-200",
                    active
                      ? "border-brand bg-brand/5 shadow-soft ring-1 ring-brand/20"
                      : "border-line bg-canvas/40 hover:border-line-strong dark:bg-white/[0.02]",
                  )}
                >
                  <span className={cn("grid size-9 place-items-center rounded-xl", m.color)}>
                    <m.icon className="size-4" />
                  </span>
                  <span className="text-sm font-bold text-ink">{m.label}</span>
                  <span className="text-[10px] font-semibold text-ink-3">Min {m.min}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink-3">
                Wallet address
              </label>
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-line-strong bg-canvas/60 px-3 py-2.5 dark:bg-white/[0.03]">
                  <ShieldCheck className="size-4 shrink-0 text-success" />
                  <span className="truncate font-mono text-xs text-ink-2">
                    {payMethod === "TRC-20"
                      ? "TQm3xP8vR2kL9wN4sB7cF2dJ6hK1uY5a"
                      : payMethod === "ERC-20"
                        ? "0x4a2c8F1bE9dD7a6C3fB0e5A2d9c7F1bE9dD7a6C"
                        : payMethod === "BTC"
                          ? "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"
                          : "GB29 NWBK 6016 1331 9268 19"}
                  </span>
                </div>
                <Button variant="outline" size="icon" onClick={() => push({ title: "Copied", desc: "Wallet address copied to clipboard.", tone: "success" })}>
                  <Download className="size-4" />
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink-3">Amount</label>
                <div className="flex items-center rounded-xl border border-line-strong bg-surface px-3 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
                  <span className="text-sm font-extrabold text-ink">$</span>
                  <input
                    defaultValue="20.00"
                    className="w-full bg-transparent px-2 py-2.5 text-sm font-bold text-ink outline-none"
                  />
                  <button className="rounded-lg bg-soft px-2 py-1 text-[10px] font-extrabold text-brand hover:bg-brand/10">
                    MAX
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-ink-3">
                  You&apos;ll receive
                </label>
                <div className="flex items-center gap-1.5 rounded-xl bg-soft px-3 py-2.5">
                  <Coins className="size-4 text-ink-3" />
                  <span className="text-sm font-extrabold text-ink">20.00 USDT</span>
                  <span className="text-[10px] text-ink-3">no fees</span>
                </div>
              </div>
            </div>

            <Button
              className="w-full"
              onClick={() => push({ title: "Withdrawal submitted!", desc: `$${20.0} to ${payMethod === "TRC-20" ? "TRC-20" : payMethod === "ERC-20" ? "ERC-20" : payMethod === "BTC" ? "Bitcoin" : "Bank"} — arrives in ~2 min.`, tone: "success" })}
            >
              <ArrowDownToLine className="size-4" /> Confirm withdrawal
            </Button>
          </div>
        </Card>
      </div>

      {/* chart + history */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <CardHeader title="Earnings trend" action={<Badge tone="success">+$46.82</Badge>} />
          <div className="mt-5">
            <WeeklyChart data={WEEK_EARNINGS} height={130} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Withdrawal history"
            subtitle="Your recent payout requests."
            action={
              <Button variant="outline" size="sm" onClick={() => push({ title: "History refreshed", tone: "info" })}>
                <RefreshCw className="size-3.5" /> Refresh
              </Button>
            }
          />
          <div className="mt-2 overflow-x-auto px-2 pb-3">
            <table className="w-full min-w-[560px] border-separate border-spacing-y-1.5 text-left">
              <thead>
                <tr className="text-[10px] font-bold uppercase tracking-widest text-ink-3">
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {WITHDRAWALS.map((w) => (
                  <tr key={w.id} className="group">
                    <td className="rounded-l-xl bg-canvas/60 px-3 py-3 font-mono text-xs font-bold text-brand dark:bg-white/[0.02]">
                      {w.id}
                    </td>
                    <td className="bg-canvas/60 px-3 py-3 dark:bg-white/[0.02]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">{w.method}</span>
                        <Badge tone="neutral">{w.network}</Badge>
                      </div>
                    </td>
                    <td className="bg-canvas/60 px-3 py-3 text-sm font-extrabold text-ink dark:bg-white/[0.02]">
                      ${w.amount.toFixed(2)}
                    </td>
                    <td className="bg-canvas/60 px-3 py-3 dark:bg-white/[0.02]">
                      <StatusBadge status={w.status} />
                    </td>
                    <td className="rounded-r-xl bg-canvas/60 px-3 py-3 text-xs font-semibold text-ink-3 dark:bg-white/[0.02]">
                      {w.date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: "completed" | "processing" | "pending" }) {
  if (status === "completed") return <Badge tone="success" dot>Completed</Badge>;
  if (status === "processing") return <Badge tone="brand" dot>Processing</Badge>;
  return <Badge tone="warning" dot>Pending</Badge>;
}