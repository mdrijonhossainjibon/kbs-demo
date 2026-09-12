"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Home,
  LayoutDashboard,
  ListChecks,
  Settings,
  ShieldCheck,
  UserPlus,
  Wallet,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { NOTIFICATIONS } from "@/lib/dashboard-data";
import type { NotificationType } from "@/lib/dashboard-data";

export type DashSection = "overview" | "tasks" | "wallet" | "referrals" | "settings";

export const NAV_ITEMS: { id: DashSection; label: string; icon: typeof Home }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "wallet", label: "Wallet & Payouts", icon: Wallet },
  { id: "referrals", label: "Referrals", icon: UserPlus },
  { id: "settings", label: "Settings", icon: Settings },
];

export function DashboardShell({
  active,
  onNavigate,
  children,
}: {
  active: DashSection;
  onNavigate: (s: DashSection) => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const unread = NOTIFICATIONS.filter((n) => n.unread).length;

  const nav = (
    <>
      <Link href="/" className="mb-8 px-2" onClick={() => setSidebarOpen(false)}>
        <Wordmark />
      </Link>

      <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-ink-3">
        Menu
      </p>
      <nav className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id);
                setSidebarOpen(false);
              }}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-200",
                isActive
                  ? "text-brand"
                  : "text-ink-2 hover:bg-soft hover:text-ink",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="dash-active-pill"
                  className="absolute inset-0 rounded-xl bg-brand/10 ring-1 ring-inset ring-brand/20"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                />
              )}
              <item.icon
                className={cn(
                  "relative z-10 size-[18px] transition-colors",
                  isActive ? "text-brand" : "text-ink-3 group-hover:text-ink-2",
                )}
              />
              <span className="relative z-10">{item.label}</span>
              {item.id === "tasks" && (
                <span className="relative z-10 ml-auto grid size-5 place-items-center rounded-full bg-brand/15 text-[10px] font-extrabold text-brand">
                  {TASK_COUNT}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-8 border-t border-line pt-4">
        <Link
          href="/work"
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
        >
          <ShieldCheck className="size-[18px] text-ink-3" />
          Work bench
          <span className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-extrabold text-success">
            <span className="size-1.5 rounded-full bg-success animate-live" /> Live
          </span>
        </Link>
        <a
          href="#"
          onClick={(e) => e.preventDefault()}
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-danger/80 transition hover:bg-danger/10 hover:text-danger"
        >
          <LogOut className="size-[18px]" />
          Sign out
        </a>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* ── desktop sidebar ── */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        {nav}
      </aside>

      {/* ── main column ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* top header */}
        <header className="app-bar sticky top-0 z-40 pt-safe">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink-2 hover:text-ink"
            >
              <MenuIcon />
            </button>
            <span className="text-base font-extrabold tracking-tight">
              Capa<span className="text-brand">task</span>
            </span>
          </div>

          <div className="hidden lg:block">
            <p className="text-sm font-bold text-ink">{greeting()}</p>
            <p className="text-xs text-ink-3">Gold Solver · Level 7</p>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {/* notifications */}
            <button
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              className="relative grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink-2 transition hover:text-ink"
            >
              <Bell className="size-[18px]" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 grid min-w-[1.1rem] place-items-center rounded-full bg-danger px-1 text-[9px] font-extrabold text-white">
                  {unread}
                </span>
              )}
            </button>
            <button
              onClick={() => onNavigate("settings")}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1 pl-1 pr-3 transition hover:border-brand/30"
            >
              <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-brand to-violet-500 text-xs font-extrabold text-white">
                RD
              </span>
              <span className="hidden text-xs font-bold text-ink sm:block">Riya</span>
            </button>
          </div>
          </div>
        </header>

        <main className="app-scroll mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:pb-10">
          {children}
        </main>
      </div>

      {/* ── mobile bottom nav ── */}
      <nav className="inset-b-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/92 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-2 py-1.5 pb-safe">
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors",
                  isActive ? "text-brand" : "text-ink-3",
                )}
              >
                <span className={cn("relative grid size-7 place-items-center rounded-lg", isActive && "bg-brand/10")}>
                  <item.icon className="size-[18px]" />
                  {item.id === "tasks" && TASK_COUNT > 0 && (
                    <span className="absolute -right-1 -top-1 size-2 rounded-full bg-brand" />
                  )}
                </span>
                {item.label.split(" ")[0]}
              </button>
            );
          })}
          <button
            onClick={() => onNavigate("settings")}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors",
              active === "settings" ? "text-brand" : "text-ink-3",
            )}
          >
            <span className="grid size-7 place-items-center rounded-lg bg-soft">
              <Settings className="size-[18px]" />
            </span>
            More
          </button>
        </div>
      </nav>

      {/* mobile sidebar sheet */}
      <Sheet open={sidebarOpen} onClose={() => setSidebarOpen(false)} side="left" className="h-full py-4">
        <nav className="flex-1 overflow-y-auto px-4">{nav}</nav>
      </Sheet>

      {/* notifications sheet */}
      <Sheet open={notifOpen} onClose={() => setNotifOpen(false)} side="right" className="h-full">
        <NotificationsPanel onClose={() => setNotifOpen(false)} />
      </Sheet>
    </div>
  );
}

const TASK_COUNT = 4;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const tones: Record<NotificationType, string> = {
    success: "bg-success/10 text-success",
    promo: "bg-violet-500/10 text-violet-500",
    system: "bg-brand/10 text-brand",
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-4 pt-6">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">Notifications</h2>
          <p className="text-xs text-ink-3">You&apos;re all caught up on the latest.</p>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-5 pb-6">
        {NOTIFICATIONS.map((n) => (
          <div key={n.id} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start gap-3">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tones[n.type]}`}>
                <Bell className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink">{n.title}</p>
                  {n.unread && <span className="size-2 shrink-0 rounded-full bg-brand" />}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{n.desc}</p>
                <p className="mt-1.5 text-[10px] font-semibold text-ink-3">{n.time}</p>
              </div>
            </div>
          </div>
        ))}
        <button
          onClick={onClose}
          className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl py-1 text-xs font-semibold text-ink-3 transition hover:text-ink"
        >
          Mark all as read <ChevronRight className="size-3" />
        </button>
      </div>
    </div>
  );
}