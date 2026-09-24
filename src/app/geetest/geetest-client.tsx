"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { GeetestPanel, GeetestV3Panel } from "@/components/captcha/panels";
import {
  GEETEST_CHALLENGE_TABS,
  findGeetestTab,
  isGeetestTabId,
  type GeetestTab,
  type GeetestTabId,
} from "@/lib/geetest-page-data";
import { GEETEST_CAPTCHA_ID } from "@/lib/geetest";
import { GEETEST_V3_GT } from "@/lib/geetest-v3";
import { cn } from "@/lib/cn";

type View = "all" | GeetestTabId;
type Outcome = { ok: boolean; at: string; note: string };

const NOW = () => new Date().toTimeString().split(" ")[0];

/**
 * GeeTest playground.
 *
 * A filter strip of challenge forms — mirroring the kolotibablo/anti-captcha task
 * list — where "ALL" shows every form stacked and each chip focuses one.
 * v3 only offers Slide; v4 offers Slide, Image, Gobang, IconCrush and Icon (the
 * latter four selected through the v4 `riskType` option).
 */
export function GeetestClient() {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initial = search.get("tab");
  const [view, setView] = useState<View>(() => (isGeetestTabId(initial) ? initial : "all"));
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    const t = search.get("tab");
    if (!isGeetestTabId(t)) return;
    setView(t);
    setOutcomes({});
    setRunKey((n) => n + 1);
  }, [search]);

  const select = useCallback(
    (id: View) => {
      setView(id);
      setOutcomes({});
      setRunKey((n) => n + 1);
      router.replace(`${pathname}?tab=${id}`, { scroll: false });
    },
    [pathname, router],
  );

  const replay = useCallback(() => {
    setOutcomes({});
    setRunKey((n) => n + 1);
  }, []);

  const record = useCallback((tabId: string, ok: boolean, note: string) => {
    setOutcomes((prev) => ({ ...prev, [tabId]: { ok, at: NOW(), note } }));
  }, []);

  const visible = view === "all" ? GEETEST_CHALLENGE_TABS : [findGeetestTab(view)].filter(Boolean) as GeetestTab[];

  return (
    <div className="min-h-screen bg-canvas">
      <header className="app-bar sticky top-0 z-40 pt-safe">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/demo"
              aria-label="Back to demo"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-2 hover:text-ink"
            >
              <ArrowLeft className="size-5" />
            </Link>
            <Wordmark />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-24 sm:px-6 sm:pb-12">
        <div className="mb-4">
          <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">GeeTest playground</h1>
          <p className="mt-1 text-sm text-ink-2">
            Every GeeTest challenge form in one place — v3 Slide, plus v4 Image, Gobang, IconCrush and Icon.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone={GEETEST_V3_GT.length > 0 ? "success" : "brand"} dot>
              v3 {GEETEST_V3_GT.length > 0 ? "Live" : "Demo key"}
            </Badge>
            <Badge tone={GEETEST_CAPTCHA_ID.length > 0 ? "success" : "brand"} dot>
              v4 {GEETEST_CAPTCHA_ID.length > 0 ? "Live" : "Demo key"}
            </Badge>
          </div>
        </div>

        {/* ── filter strip: ALL + each challenge form ── */}
        <div className="mb-5 flex flex-wrap gap-2">
          <ChipButton id="all" label="ALL" active={view === "all"} onSelect={select} />
          {GEETEST_CHALLENGE_TABS.map((t) => (
            <ChipButton key={t.id} id={t.id} label={t.chip} active={view === t.id} onSelect={select} />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pb-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-ink-3">
            {view === "all" ? `All challenges (${visible.length})` : "Selected challenge"}
          </p>
          <button
            type="button"
            onClick={replay}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-bold text-ink-2 transition hover:text-ink"
          >
            <RefreshCw className="size-3.5" /> Reset {view === "all" ? "all" : ""}
          </button>
        </div>

        <div className="space-y-5">
          {visible.map((tab) => (
            <ChallengeCard
              key={`${tab.id}-${runKey}`}
              tab={tab}
              outcome={outcomes[tab.id] ?? null}
              onResult={(ok, note) => record(tab.id, ok, note)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

function ChipButton({
  id,
  label,
  active,
  onSelect,
}: {
  id: View;
  label: string;
  active: boolean;
  onSelect: (id: View) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className={cn(
        "relative overflow-hidden rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors duration-200",
        active ? "border-brand/30 text-brand" : "border-line bg-surface text-ink-2 hover:text-ink",
      )}
    >
      {active && (
        <motion.span
          layoutId="geetest-chip-pill"
          className="absolute inset-0 bg-brand/10 ring-1 ring-inset ring-brand/20"
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
        />
      )}
      <span className="relative z-10">{label}</span>
    </button>
  );
}

function ChallengeCard({
  tab,
  outcome,
  onResult,
}: {
  tab: GeetestTab;
  outcome: Outcome | null;
  onResult: (ok: boolean, note: string) => void;
}) {
  const note = (ok: boolean) =>
    ok ? `GeeTest v${tab.version} ${tab.label} validated.` : `GeeTest v${tab.version} ${tab.label} failed.`;

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-soft sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-xl text-[10px] font-extrabold",
              tab.version === 3 ? "bg-warning/10 text-warning" : "bg-brand/10 text-brand",
            )}
          >
            v{tab.version}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold tracking-tight text-ink">{tab.label}</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-3">{tab.blurb}</p>
          </div>
        </div>
        <AnimatePresence mode="wait">
          {outcome && (
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold",
                outcome.ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
              )}
            >
              {outcome.ok ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
              <span className="font-mono text-[10px] opacity-70">{outcome.at}</span>
              {outcome.ok ? "Passed" : "Failed"}
              {outcome.ok && <Check className="size-3.5" />}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex justify-center">
        <div className="w-full max-w-[560px]">
          {tab.version === 3 ? (
            <GeetestV3Panel
              product={tab.product}
              challengeType={tab.challengeType}
              onDone={(ok) => onResult(ok, note(ok))}
            />
          ) : (
            <GeetestPanel
              product={tab.product}
              riskType={tab.riskType}
              label={tab.label}
              onDone={(ok) => onResult(ok, note(ok))}
            />
          )}
        </div>
      </div>
    </section>
  );
}
