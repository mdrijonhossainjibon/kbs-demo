"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  ChevronRight,
  Clock3,
  Coins,
  Filter,
  Loader2,
  Play,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TASK_QUEUE, type TaskItem } from "@/lib/dashboard-data";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

type Filter = "all" | "captcha" | "data" | "text";

export function Tasks() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [queueing, setQueueing] = useState<string | null>(null);
  const { push } = useToast();

  const filtered = TASK_QUEUE.filter((t) => {
    if (filter !== "all" && t.type !== filter) return false;
    if (query && !t.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  function enqueue(t: TaskItem) {
    if (!t.href) {
      setQueueing(t.id);
      setTimeout(() => {
        setQueueing(null);
        push({ title: "Added to queue", desc: `${t.name} — ${t.remaining.toLocaleString()} tasks ready.`, tone: "success" });
      }, 900);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Task marketplace</h1>
        <p className="mt-1 text-sm text-ink-2">Plenty of work, always available.</p>
      </div>

      {/* filter + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "captcha", "data", "text"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-bold capitalize transition-all duration-200",
                filter === f
                  ? "bg-gradient-to-r from-brand to-violet-500 text-white shadow-glow"
                  : "border border-line bg-surface text-ink-2 hover:text-ink",
              )}
            >
              {f === "all" ? "All tasks" : f}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks…"
              className="h-10 w-full rounded-xl border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </div>
          <Button variant="outline" size="icon" aria-label="Filter">
            <SlidersHorizontal className="size-4" />
          </Button>
        </div>
      </div>

      {/* queue stats strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: "Total available", v: "19,765", icon: Zap, tone: "text-brand bg-brand/10" },
          { l: "Captcha", v: "4,820", icon: ShieldCheck, tone: "text-violet-500 bg-violet-500/10" },
          { l: "Data", v: "12,740", icon: Brain, tone: "text-success bg-success/10" },
          { l: "Text", v: "2,205", icon: Coins, tone: "text-warning bg-warning/10" },
        ].map((s) => (
          <div key={s.l} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", s.tone)}>
              <s.icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-extrabold leading-tight text-ink">{s.v}</p>
              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-ink-3">{s.l}</p>
            </div>
          </div>
        ))}
      </div>

      {/* task cards */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Search}
            title="No tasks found"
            description="Try a different filter or search term."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
              >
                Clear filters
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence>
            {filtered.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
              >
                <Card className="group h-full p-5 transition-shadow duration-300 hover:shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-2xl bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                        <TypeIcon type={t.type} />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-[15px] font-bold text-ink">{t.name}</h3>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge tone={typeTone(t.type)}>{t.type}</Badge>
                          <Badge tone={diffTone(t.difficulty)}>{t.difficulty}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold tracking-tight text-success">${t.reward.toFixed(2)}</p>
                      <p className="text-[10px] font-semibold text-ink-3">per task</p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-ink-2">{t.desc}</p>

                  <div className="mt-4 flex items-center gap-3 border-t border-line pt-4 text-xs font-semibold text-ink-2">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="size-3.5 text-ink-3" /> {t.eta}
                    </span>
                    <span className="size-1 rounded-full bg-line-strong" />
                    <span className="inline-flex items-center gap-1">
                      <Zap className="size-3.5 text-warning" /> {t.remaining.toLocaleString()} left
                    </span>
                  </div>

                  <div className="mt-4 flex gap-2">
                    {t.href ? (
                      <Link href={t.href} className="flex-1">
                        <Button className="w-full">
                          <Play className="size-4" /> Start solving
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        className="flex-1"
                        loading={queueing === t.id}
                        onClick={() => enqueue(t)}
                      >
                        {queueing === t.id ? "Joining…" : "Queue up"}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Task details"
                      onClick={() => push({ title: t.name, desc: t.desc, tone: "info" })}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function typeTone(t: TaskItem["type"]) {
  return t === "captcha" ? "brand" : t === "data" ? "success" : "warning";
}

function diffTone(d: TaskItem["difficulty"]) {
  return d === "Easy" ? "success" : d === "Medium" ? "warning" : "danger";
}

function TypeIcon({ type }: { type: TaskItem["type"] }) {
  if (type === "data") return <Brain className="size-5" />;
  if (type === "text") return <Coins className="size-5" />;
  return <ShieldCheck className="size-5" />;
}