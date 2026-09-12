"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  CircleX,
  Coins,
  Gamepad2,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MousePointerClick,
  Move,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import {
  ANNOUNCEMENT,
  MENU_GROUPS,
  NEWS,
  QUICK_ACCESS,
  START_TASKS,
  type StartTask,
} from "@/lib/start-data";

const LANG = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "bn", label: "বাংলা", flag: "🇧🇩" },
  { code: "hi", label: "हिंदी", flag: "🇮🇳" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "es", label: "Español", flag: "🇪🇸" },
];

export default function StartPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <StartInner />
    </Suspense>
  );
}

function StartInner() {
  const search = useSearchParams();
  const user = search.get("user") || "worker123";
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(START_TASKS.map((t) => [t.id, !!t.defaultOn])),
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* balance */}
      <div className="flex items-center justify-between border-b border-line px-4 py-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-violet-500 text-xs font-extrabold text-white">
            {user.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{user}</p>
            <p className="text-[11px] text-ink-3">Worker account</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm font-extrabold text-success">$0.0153</p>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-3">Balance</p>
        </div>
      </div>

      {/* menu */}
      <nav className="app-scroll flex-1 overflow-y-auto px-2 py-3">
        {MENU_GROUPS.map((group) => (
          <MenuGroup key={group.id} group={group} onNavigate={() => setMenuOpen(false)} />
        ))}
      </nav>

      <div className="border-t border-line px-2 py-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-danger/80 transition hover:bg-danger/10 hover:text-danger"
        >
          <LogOut className="size-[18px]" />
          Sign out
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] bg-canvas">
      {/* ── desktop sidebar ── */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-5 py-4">
          <Link href="/">
            <Wordmark />
          </Link>
        </div>
        {sidebar}
      </aside>

      {/* ── main ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* app bar */}
        <header className="app-bar sticky top-0 z-40 pt-safe">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <button
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink-2 transition hover:text-ink"
              >
                <Menu className="size-5" />
              </button>
              <span className="text-base font-extrabold tracking-tight">
                Capa<span className="text-brand">task</span>
              </span>
            </div>

            <div className="hidden lg:block">
              <h1 className="text-lg font-extrabold tracking-tight text-ink">Start Working</h1>
              <p className="text-xs text-ink-3">Pick your task types and start earning.</p>
            </div>

            <div className="flex items-center gap-2">
              {/* language */}
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setLangOpen((v) => !v)}
                  className="flex items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-ink-2 transition hover:text-ink"
                >
                  <span>{LANG.find((l) => l.code === lang)?.flag}</span>
                  <span className="hidden md:inline">{LANG.find((l) => l.code === lang)?.label}</span>
                  <ChevronDown className="size-3.5" />
                </button>
                <AnimatePresence>
                  {langOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
                    >
                      {LANG.map((l) => (
                        <button
                          key={l.code}
                          onClick={() => {
                            setLang(l.code);
                            setLangOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium transition hover:bg-soft",
                            lang === l.code ? "text-brand" : "text-ink-2",
                          )}
                        >
                          <span>{l.flag}</span> {l.label}
                          {lang === l.code && <Check className="ml-auto size-3.5" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <ThemeToggle />
              <button
                aria-label="Notifications"
                className="relative grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink-2 transition hover:text-ink"
              >
                <Bell className="size-[18px]" />
                <span className="absolute -right-1 -top-1 grid min-w-[1.1rem] place-items-center rounded-full bg-danger px-1 text-[9px] font-extrabold text-white">
                  2
                </span>
              </button>
              <Link
                href="/work"
                className="hidden items-center gap-1.5 rounded-xl bg-brand-gradient px-3.5 py-2 text-xs font-bold text-white shadow-glow transition hover:brightness-110 sm:inline-flex"
              >
                <Zap className="size-3.5" /> Start Working
              </Link>
            </div>
          </div>
        </header>

        {/* body */}
        <main className="app-scroll mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-bottombar sm:px-6 lg:pb-10">
          {/* quick access */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUICK_ACCESS.map((q) => (
              <Link
                key={q.id}
                href={q.href}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-4 text-center shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card"
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <QuickIcon name={q.icon} />
                </span>
                <span className="text-xs font-bold text-ink">{q.label}</span>
              </Link>
            ))}
          </div>

          {/* announcement */}
          <AnimatePresence>
            {showAnnouncement && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4"
              >
                <div className="flex flex-col gap-3 rounded-2xl border border-brand/25 bg-brand/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                      <Megaphone className="size-4" />
                    </span>
                    <p className="text-sm leading-relaxed text-ink-2">{ANNOUNCEMENT}</p>
                  </div>
                  <button
                    onClick={() => setShowAnnouncement(false)}
                    className="shrink-0 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white transition hover:brightness-110"
                  >
                    Ok, got it
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* readiness checklist */}
          <div className="mt-5 rounded-2xl border border-line bg-surface p-4 shadow-soft">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="size-4 text-brand" />
              <h2 className="text-sm font-bold text-ink">System readiness</h2>
              <Badge tone="success" dot className="ml-auto">
                Account fine
              </Badge>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <CheckRow label="Plugin installed" ok={false} hint="Installation instructions" />
              <CheckRow label="Browser compatible" ok />
              <CheckRow label="Certificate installed" ok />
              <CheckRow label="Extension running" ok={false} hint="Installation instructions" />
            </div>
          </div>

          {/* task dashboard */}
          <div className="mt-6 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-ink">Task types</h2>
              <p className="text-xs text-ink-2">Enable what you want to receive — bids update live.</p>
            </div>
            <Badge tone="brand">
              <Sparkles className="size-3" /> Dynamic bids
            </Badge>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {START_TASKS.map((t, i) => (
              <TaskCard
                key={t.id}
                task={t}
                index={i}
                on={toggles[t.id]}
                onToggle={() => setToggles((p) => ({ ...p, [t.id]: !p[t.id] }))}
              />
            ))}
          </div>

          {/* news */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">News & updates</h2>
            <div className="mt-4 space-y-3">
              {NEWS.map((n) => (
                <div key={n.date} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand">{n.date}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{n.text}</p>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>

      {/* mobile sidebar sheet */}
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} side="left" className="h-full py-2">
        <div className="px-5 pb-2 pt-4">
          <Wordmark />
        </div>
        <div className="flex-1 overflow-y-auto">{sidebar}</div>
      </Sheet>

      {/* mobile bottom nav */}
      <nav className="inset-b-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/92 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-[680px] items-stretch px-2 pb-safe">
          <BottomTab href="/start" icon={Zap} label="Start" active />
          <BottomTab href="/work" icon={ShieldCheck} label="Work" />
          <BottomTab href="/dashboard" icon={LayoutDashboard} label="Dashboard" />
          <BottomTab href="/dashboard" icon={Coins} label="Wallet" />
        </div>
      </nav>
    </div>
  );
}

function QuickIcon({ name }: { name: string }) {
  if (name === "zap") return <Zap className="size-5" />;
  if (name === "send") return <Send className="size-5" />;
  if (name === "chart") return <BarChart3 className="size-5" />;
  return <Users className="size-5" />;
}

function TaskIcon({ id }: { id: string }) {
  if (id === "recaptcha") return <BadgeCheck className="size-5" />;
  if (id === "image") return <ImageIcon className="size-5" />;
  if (id === "funcaptcha") return <Gamepad2 className="size-5" />;
  if (id === "geetest") return <Move className="size-5" />;
  if (id === "antigate") return <MousePointerClick className="size-5" />;
  if (id === "coordinates") return <MousePointerClick className="size-5" />;
  return <ImageIcon className="size-5" />;
}

function CheckRow({ label, ok, hint }: { label: string; ok: boolean; hint?: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-soft px-3 py-2.5">
      <span className={cn("grid size-5 shrink-0 place-items-center", ok ? "text-success" : "text-danger")}>
        {ok ? <Check className="size-4" strokeWidth={3} /> : <CircleX className="size-4" />}
      </span>
      <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink-2">{label}</span>
      {!ok && hint && (
        <a href="#" className="shrink-0 text-[11px] font-bold text-brand hover:underline">
          Fix
        </a>
      )}
    </div>
  );
}

function TaskCard({
  task,
  index,
  on,
  onToggle,
}: {
  task: StartTask;
  index: number;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3) }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition-shadow duration-300 hover:shadow-card"
    >
      <div className={cn("h-1 w-full bg-gradient-to-r", task.accent)} />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={cn("grid size-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-glow", task.accent)}>
              <TaskIcon id={task.id} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold leading-tight text-ink">{task.title}</h3>
              <p className="mt-0.5 text-[11px] text-ink-3">{task.subtitle}</p>
            </div>
          </div>
          {task.badge && task.badgeTone && <Badge tone={task.badgeTone}>{task.badge}</Badge>}
        </div>

        {/* bid + demand */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-soft px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-3">Current bid</p>
            <p className="mt-0.5 text-sm font-extrabold text-success">{task.bid}</p>
          </div>
          <div className="rounded-xl bg-soft px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-3">Demand</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${task.demand}%` }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className={cn("h-full rounded-full bg-gradient-to-r", task.accent)}
              />
            </div>
            <p className="mt-1 text-[10px] font-bold text-ink-2">{task.demand}%</p>
          </div>
        </div>

        {/* extra rows */}
        {task.rows && task.rows.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {task.rows.map((r) => (
              <li key={r.key} className="flex items-center justify-between text-[12px]">
                <span className="text-ink-3">{r.key}</span>
                <span className="font-bold text-ink">{r.value}</span>
              </li>
            ))}
          </ul>
        )}

        {/* checks */}
        {task.checks && task.checks.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {task.checks.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-[12px]">
                <span className={cn("grid size-4 shrink-0 place-items-center", c.ok ? "text-success" : "text-danger")}>
                  {c.ok ? <Check className="size-3.5" strokeWidth={3} /> : <CircleX className="size-3.5" />}
                </span>
                <span className="text-ink-2">{c.label}</span>
              </li>
            ))}
          </ul>
        )}

        {task.requiresSetup && task.note && (
          <p className="mt-3 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2 text-[11px] leading-relaxed text-danger">
            {task.note}
          </p>
        )}

        {/* toggle footer */}
        <button
          onClick={onToggle}
          disabled={task.requiresSetup && !on}
          className={cn(
            "mt-4 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition",
            on ? "border-brand/30 bg-brand/5" : "border-line hover:border-line-strong",
            task.requiresSetup && "opacity-70",
          )}
        >
          <span className="text-[12px] font-bold text-ink">
            {task.requiresSetup ? "Setup required" : "Receive tasks"}
          </span>
          <span
            className={cn(
              "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300",
              on ? "bg-brand" : "bg-line-strong",
            )}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className={cn(
                "absolute top-0.5 grid size-5 place-items-center rounded-full bg-white shadow",
                on ? "left-[1.4rem]" : "left-0.5",
              )}
            >
              {on ? <Check className="size-3 text-brand" strokeWidth={3.5} /> : <X className="size-3 text-ink-3" />}
            </motion.span>
          </span>
        </button>
      </div>
    </motion.div>
  );
}

function MenuGroup({
  group,
  onNavigate,
}: {
  group: (typeof MENU_GROUPS)[number];
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mb-2">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-ink transition hover:bg-soft"
      >
        <MenuGroupIcon id={group.id} />
        <span className="flex-1 text-left">{group.label}</span>
        <ChevronDown className={cn("size-4 text-ink-3 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            {group.items.map((item) => (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "ml-4 block rounded-lg px-3 py-2 text-[13px] font-medium transition",
                    item.active ? "bg-brand/10 font-bold text-brand" : "text-ink-2 hover:bg-soft hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuGroupIcon({ id }: { id: string }) {
  if (id === "captchas") return <ShieldCheck className="size-[18px] text-brand" />;
  if (id === "finance") return <Coins className="size-[18px] text-success" />;
  if (id === "settings") return <Settings className="size-[18px] text-ink-3" />;
  if (id === "referrals") return <Users className="size-[18px] text-violet-500" />;
  return <HelpCircle className="size-[18px] text-ink-3" />;
}

function BottomTab({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: typeof Zap;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-bold transition-colors",
        active ? "text-brand" : "text-ink-3 hover:text-ink-2",
      )}
    >
      <span className={cn("grid size-7 place-items-center rounded-lg", active && "bg-brand/10")}>
        <Icon className="size-[18px]" />
      </span>
      {label}
    </Link>
  );
}
