"use client";

import { useState } from "react";
import {
  Bell,
  BellRing,
  ChevronRight,
  CreditCard,
  Globe2,
  KeyRound,
  Languages,
  LogOut,
  Moon,
  Palette,
  Smartphone,
  Sun,
  Trash2,
  Trophy,
  UserRound,
  Wallet,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { profile } from "@/lib/dashboard-data";
import { useToast } from "@/components/ui/toast";
import { motion } from "framer-motion";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function Settings() {
  const { push } = useToast();
  const [notifOn, setNotifOn] = useState(true);
  const [emailOn, setEmailOn] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-2">Manage your account, security and preferences.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          {/* profile card */}
          <Card className="p-5 text-center">
            <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-brand to-violet-500 text-xl font-extrabold text-white shadow-glow">
              RD
            </div>
            <h3 className="mt-3 text-lg font-extrabold tracking-tight text-ink">{profile.name}</h3>
            <p className="text-xs text-ink-3">@{profile.username}</p>
            <div className="mt-3 flex justify-center gap-2">
              <Badge tone="warning"><Trophy className="size-3" /> Gold Solver</Badge>
              <Badge tone="success" dot>Verified</Badge>
            </div>
            <p className="mt-4 text-[11px] font-semibold text-ink-3">
              Joined {profile.joined} · Level 7
            </p>
          </Card>

          {/* account links */}
          <Card className="p-2">
            {[
              { icon: UserRound, label: "Edit profile", desc: "Name, photo, language" },
              { icon: Wallet, label: "Payout address", desc: profile.payoutAddress },
              { icon: CreditCard, label: "Linked accounts", desc: "TRC-20 · ERC-20 · BTC" },
              { icon: KeyRound, label: "Password & security", desc: "Change password, 2FA" },
            ].map((row) => (
              <button
                key={row.label}
                onClick={() => push({ title: row.label, desc: row.desc, tone: "info" })}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-soft"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-soft text-brand">
                  <row.icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-ink">{row.label}</span>
                  <span className="block truncate text-[11px] text-ink-3">{row.desc}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink-3" />
              </button>
            ))}
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          {/* appearance */}
          <Card className="p-5">
            <CardHeader
              title="Appearance"
              subtitle="Theme applies across the whole app."
              action={<Palette className="size-4 text-ink-3" />}
            />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <ThemeChoice
                mode="light"
                label="Light"
                desc="Clean & bright"
                icon={Sun}
                onClick={() => document.documentElement.classList.remove("dark")}
                active={false}
              />
              <ThemeChoice
                mode="dark"
                label="Dark"
                desc="Easy on the eyes"
                icon={Moon}
                onClick={() => document.documentElement.classList.add("dark")}
                active={false}
              />
            </div>
          </Card>

          {/* notifications */}
          <Card className="p-5">
            <CardHeader
              title="Notifications"
              subtitle="Choose what reaches you."
              action={<Bell className="size-4 text-ink-3" />}
            />
            <div className="mt-2 space-y-2">
              <ToggleRow
                icon={BellRing}
                title="Push notifications"
                desc="Instant alerts when tasks drop or payouts arrive."
                checked={notifOn}
                onChange={setNotifOn}
              />
              <ToggleRow
                icon={Bell}
                title="Email summary"
                desc="Daily digest of your earnings and stats."
                checked={emailOn}
                onChange={setEmailOn}
              />
            </div>
          </Card>

          {/* security */}
          <Card className="p-5">
            <CardHeader
              title="Security"
              subtitle="Keep your account safe."
              action={<Badge tone="success" dot>Protected</Badge>}
            />
            <div className="mt-4 space-y-2">
              {[
                { icon: KeyRound, label: "Two-factor authentication", desc: "Not enabled", danger: false },
                { icon: Smartphone, label: "Active sessions", desc: "Windows · Chrome", danger: false },
                { icon: Globe2, label: "Withdrawal allowlist", desc: "2 addresses locked", danger: false },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-xl bg-soft text-ink-2">
                      <row.icon className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink">{row.label}</p>
                      <p className={cn("text-[11px]", row.danger ? "text-danger" : "text-ink-3")}>{row.desc}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={row.label === "Two-factor authentication" ? "primary" : "outline"}
                    onClick={() => push({ title: row.label, desc: row.desc, tone: "info" })}
                  >
                    {row.label === "Two-factor authentication" ? "Enable" : "Manage"}
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* danger zone */}
          <Card className="border-danger/20 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-danger/10 text-danger">
                  <Trash2 className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-danger">Close account</p>
                  <p className="text-[11px] text-ink-3">Permanently delete your account and withdraw all funds.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href="/">
                  <Button variant="danger" onClick={() => push({ title: "Account closed", desc: "Demo action — nothing was deleted.", tone: "info" })}>
                    <LogOut className="size-4" /> Close account
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ThemeChoice({
  mode,
  label,
  desc,
  icon: Icon,
  onClick,
  active,
}: {
  mode: "light" | "dark";
  label: string;
  desc: string;
  icon: typeof Sun;
  onClick: () => void;
  active: boolean;
}) {
  return (
    <button
      onClick={() => {
        onClick();
        try {
          localStorage.setItem("captask-theme", mode);
        } catch { /* ignore */ }
      }}
      className={cn(
        "flex items-center gap-3 rounded-2xl border p-4 text-left transition-all",
        active
          ? "border-brand bg-brand/5 ring-1 ring-brand/20"
          : "border-line hover:border-line-strong",
      )}
    >
      <span className={cn("grid size-9 place-items-center rounded-xl", mode === "light" ? "bg-warning/10 text-warning" : "bg-violet-500/10 text-violet-500")}>
        <Icon className="size-4" />
      </span>
      <span className="flex-1">
        <span className="block text-sm font-bold text-ink">{label}</span>
        <span className="block text-[11px] text-ink-3">{desc}</span>
      </span>
      <span className={cn("grid size-5 place-items-center rounded-full border-2", active ? "border-brand" : "border-line-strong")}>
        {active && <span className="size-2.5 rounded-full bg-brand" />}
      </span>
    </button>
  );
}

function ToggleRow({
  icon: Icon,
  title,
  desc,
  checked,
  onChange,
}: {
  icon: typeof Bell;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-line p-3.5 text-left transition hover:border-line-strong"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-soft text-brand">
          <Icon className="size-4" />
        </span>
        <div>
          <p className="text-sm font-bold text-ink">{title}</p>
          <p className="text-[11px] text-ink-3">{desc}</p>
        </div>
      </div>
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300",
          checked ? "bg-brand" : "bg-line-strong",
        )}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
          className={cn(
            "absolute top-0.5 grid size-5 place-items-center rounded-full bg-white shadow",
            checked ? "left-[1.4rem]" : "left-0.5",
          )}
        >
          {checked ? <BellRing className="size-3 text-brand" /> : <Bell className="size-3 text-ink-3" />}
        </motion.span>
      </span>
    </button>
  );
}