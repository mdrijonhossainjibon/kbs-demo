"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Database,
  Gauge,
  Info,
  Loader2,
  LogOut,
  Pause,
  Play,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { composeGrid } from "@/lib/compose-grid";
import {
  HCAPTCHA_SITEKEY,
  HCAPTCHA_CONFIGURED,
  waitForHcaptcha,
} from "@/lib/hcaptcha";
import {
  RECAPTCHA_SITEKEY,
  RECAPTCHA_CONFIGURED,
  waitForRecaptcha,
} from "@/lib/recaptcha";
import {
  TURNSTILE_SITEKEY,
  TURNSTILE_CONFIGURED,
  waitForTurnstile,
} from "@/lib/turnstile";
import {
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  clearStore,
  readStore,
  saveSession,
  type WorkSettings,
  type WorkStats,
} from "@/lib/work-store";

type RoundTile = { index: number; cat: string; label: string; url: string; isTarget: boolean };
type Round = {
  targetLabel: string;
  targetCat: string;
  targetCount: number;
  tiles: RoundTile[];
  gridDataUrl: string; // composed base64 → single .gr-image challenge image
};

type ChallengeKind = "kbs" | "recaptcha" | "hcaptcha" | "cloudflare";

type Activity =
  | { kind: "kbs"; round: Round | null; selected: Set<number>; locked: boolean; loading: boolean }
  | { kind: "recaptcha"; phase: "widget" | "done" }
  | { kind: "hcaptcha"; phase: "widget" | "done" }
  | { kind: "cloudflare"; phase: "widget" | "done" };

interface LogLine {
  t: string;
  m: string;
  k: "info" | "ok" | "err" | "warn";
}

const RNG = Math.random;

type StatusTone = "info" | "ok" | "err" | "warn";

export default function WorkPage() {
  return (
    <Suspense fallback={<div style={{ background: "#f5f5f3" }} />}>
      <WorkInner />
    </Suspense>
  );
}

function WorkInner() {
  const search = useSearchParams();
  const user = search.get("user") || "worker123";

  // ── restored snapshot from localStorage (read lazily on first render) ──
  const restored = useRef<ReturnType<typeof readStore>>(null);
  if (restored.current === null) restored.current = readStore();
  const boot = restored.current;

  const [stats, setStats] = useState<WorkStats>(() => boot?.stats ?? DEFAULT_STATS);
  const [settings, setSettings] = useState<WorkSettings>(() => boot?.settings ?? DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  const { balance, total, correct, wrong, v3Score } = stats;
  const setBalance = (v: number | ((n: number) => number)) =>
    setStats((s) => ({ ...s, balance: typeof v === "function" ? v(s.balance) : v }));
  const setTotal = (v: number | ((n: number) => number)) =>
    setStats((s) => ({ ...s, total: typeof v === "function" ? v(s.total) : v }));
  const setCorrect = (v: number | ((n: number) => number)) =>
    setStats((s) => ({ ...s, correct: typeof v === "function" ? v(s.correct) : v }));
  const setWrong = (v: number | ((n: number) => number)) =>
    setStats((s) => ({ ...s, wrong: typeof v === "function" ? v(s.wrong) : v }));
  const setV3Score = (v: string) => setStats((s) => ({ ...s, v3Score: v }));

  const [activity, setActivity] = useState<Activity>({ kind: "kbs", round: null, selected: new Set(), locked: false, loading: true });
  const [status, setStatus] = useState("Starting…");
  const [statusTone, setStatusTone] = useState<"info" | "ok" | "err" | "warn">("info");
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [log, setLog] = useState<LogLine[]>(() => boot?.log ?? []);
  const solvedRef = useRef(0);
  const busyRef = useRef(false);
  const pausedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const now = () => new Date().toTimeString().split(" ")[0];
  const pushLog = useCallback((m: string, k: LogLine["k"] = "info") => {
    setLog((prev) => [...prev.slice(-80), { t: now(), m, k }]);
  }, []);

  const setStat = useCallback((text: string, tone: StatusTone = "info") => {
    setStatus(text);
    setStatusTone(tone);
  }, []);

  // mark hydrated after paint so the first autosave does not wipe saved data
  useEffect(() => {
    setHydrated(true);
  }, []);

  // autosave the snapshot whenever tracked values change
  useEffect(() => {
    if (!hydrated) return;
    saveSession({ stats, settings, log, user });
  }, [hydrated, stats, settings, log, user]);

  // clear everything this app persisted and reset in-memory state
  const resetSession = useCallback(() => {
    clearStore();
    setStats({ ...DEFAULT_STATS });
    setLog([]);
    solvedRef.current = 0;
    pushLog("Local data cleared", "warn");
    setStat("Saved data cleared.", "warn");
  }, [pushLog, setStat]);

  // ── Task scheduler refs ─────────────────────────────────────────
  // KBS image captcha appears exactly ONCE — the very first task on page load.
  // After that every task is a real challenge (Turnstile / reCAPTCHA / hCaptcha),
  // each one chaining straight into the next.
  const kbsServedRef = useRef(false);
  // Last dealt challenge — used to avoid showing the same one twice in a row.
  const lastChallengeRef = useRef<ChallengeKind | null>(null);
  // Bumped for every task so consecutive same-kind challenges remount cleanly.
  const [taskSeq, setTaskSeq] = useState(0);
  const dealChallenge = useCallback(
    (kind: Exclude<ChallengeKind, "kbs">) => {
      lastChallengeRef.current = kind;
      setTaskSeq((n) => n + 1);
      setActivity(
        kind === "cloudflare"
          ? { kind: "cloudflare", phase: "widget" }
          : kind === "hcaptcha"
            ? { kind: "hcaptcha", phase: "widget" }
            : { kind: "recaptcha", phase: "widget" },
      );
    },
    [],
  );

  const loadKbs = useCallback(
    async (auto = false) => {
      if (auto && pausedRef.current) return;
      busyRef.current = true;
      setActivity((a) => (a.kind === "kbs" ? { ...a, loading: true, locked: false, selected: new Set() } : { kind: "kbs", round: null, selected: new Set(), locked: false, loading: true }));
      try {
        const res = await fetch("/api/kbs/round", { cache: "no-store" });
        if (!res.ok) throw new Error("round");
        const raw: Omit<Round, "gridDataUrl"> = await res.json();
        // sort by index so the composed 3×3 grid matches the .cell overlay order
        const tiles = [...raw.tiles].sort((a, b) => a.index - b.index);
        const gridDataUrl = await composeGrid(tiles.map((t) => t.url));
        const round: Round = { ...raw, tiles, gridDataUrl };
        setActivity({ kind: "kbs", round, selected: new Set<number>(), locked: false, loading: false });
        setStat(`Find object "${round.targetLabel}" — click the matching tiles.`);
        if (auto) pushLog(`New captcha — target "${round.targetLabel}"`, "info");
      } catch {
        setStat("Failed to load captcha — check backend dataset.", "err");
        pushLog("Backend round load error", "err");
        setActivity({ kind: "kbs", round: null, selected: new Set(), locked: false, loading: false });
      } finally {
        busyRef.current = false;
      }
    },
    [pushLog],
  );

  // Auto-start: the work mode begins immediately; pause/play is the only control.
  useEffect(() => {
    if (boot && (boot.stats.total > 0 || boot.stats.balance > 0)) {
      pushLog(
        `Restored saved progress — ${boot.stats.correct} solved, $${(boot.stats.balance / 100).toFixed(4)}`,
        "ok",
      );
    }
    setStat("Waiting for tasks…");
    pushLog("Worker online — waiting for tasks", "ok");
    kbsServedRef.current = true; // the one-and-only KBS task, on page load
    void loadKbs(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep pause state in a ref so the scheduling timer always sees the truth
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // ── Task scheduler ──────────────────────────────────────────────
  // Only challenges with a real configured sitekey are dealt — no test keys,
  // no auto-pass. If nothing is configured, fall back to the image captcha.
  function scheduleNext(wasCorrect: boolean) {
    solvedRef.current += 1;
    timerRef.current = setTimeout(() => {
      if (pausedRef.current) return;

      const all: Exclude<ChallengeKind, "kbs">[] = ["cloudflare", "recaptcha", "hcaptcha"];
      const available = all.filter((k) =>
        k === "cloudflare" ? TURNSTILE_CONFIGURED : k === "recaptcha" ? RECAPTCHA_CONFIGURED : HCAPTCHA_CONFIGURED,
      );

      if (available.length === 0) {
        pushLog("No real challenge configured — serving image captcha", "warn");
        kbsServedRef.current = true;
        void loadKbs(true);
        return;
      }

      // weighted so Turnstile & reCAPTCHA lead, hCaptcha follows
      const weighted = [
        ...available.filter((k) => k === "cloudflare").flatMap((k) => [k, k, k, k]),
        ...available.filter((k) => k === "recaptcha").flatMap((k) => [k, k, k, k]),
        ...available.filter((k) => k === "hcaptcha").flatMap((k) => [k, k]),
      ];
      const options = weighted.filter((k) => k !== lastChallengeRef.current);
      const pool = options.length > 0 ? options : weighted;
      const pick = pool[Math.floor(RNG() * pool.length)];

      setStat(
        pick === "cloudflare"
          ? "Cloudflare Turnstile verification…"
          : pick === "hcaptcha"
            ? "hCaptcha challenge…"
            : "Google reCAPTCHA challenge…",
        "warn",
      );
      if (pick === "cloudflare") {
        dealChallenge("cloudflare");
        pushLog("Cloudflare Turnstile appeared", "warn");
      } else if (pick === "hcaptcha") {
        dealChallenge("hcaptcha");
        pushLog("hCaptcha appeared", "warn");
      } else {
        dealChallenge("recaptcha");
        pushLog("Google reCAPTCHA appeared", "warn");
      }
    }, wasCorrect ? 700 : 2000);
  }

  /** play/pause — when resuming with no active round, pull a fresh task */
  function togglePause() {
    setPaused((prev) => {
      const next = !prev;
      if (next) {
        if (timerRef.current) clearTimeout(timerRef.current);
        setStat("Paused — press play to receive tasks.", "warn");
        pushLog("Paused by worker", "warn");
      } else {
        setStat("Resumed — waiting for tasks…", "info");
        pushLog("Resumed by worker", "ok");
        const a = activity;
        // resume the in-flight KBS round, otherwise schedule the next task
        if (a.kind === "kbs" && (a.round || a.loading)) return next;
        scheduleNext(true);
      }
      return next;
    });
  }

  function verifyKbs() {
    const a = activity;
    if (a.kind !== "kbs" || a.locked || a.loading || !a.round) return;
    const chosen = new Set(a.selected);
    const correctSet = new Set(a.round.tiles.filter((t) => t.isTarget).map((t) => t.index));
    const ok = chosen.size === correctSet.size && [...chosen].every((i) => correctSet.has(i));
    setActivity((prev) => (prev.kind === "kbs" ? { ...prev, locked: true } : prev));
    setTotal((n) => n + 1);
    if (ok) {
      const earn = a.round.targetCount;
      setBalance((n) => n + earn);
      setCorrect((n) => n + 1);
      setV3Score((0.7 + RNG() * 0.2).toFixed(1));
      setStat(`Correct! +${earn} cents`, "ok");
      pushLog(`Solved correctly (+${earn}c)`, "ok");
      scheduleNext(true);
    } else {
      setWrong((n) => n + 1);
      setStat(`Incorrect — answer: "${a.round.targetLabel}"`, "err");
      pushLog(`Wrong — expected [${[...correctSet].join(", ")}]`, "err");
      scheduleNext(false);
    }
  }

  // Record a real-challenge outcome so it counts toward persisted stats.
  function recordChallenge(ok: boolean, earnCents = 1) {
    setTotal((n) => n + 1);
    if (ok) {
      setCorrect((n) => n + 1);
      setBalance((n) => n + earnCents);
      setV3Score((0.7 + RNG() * 0.2).toFixed(1));
    } else {
      setWrong((n) => n + 1);
    }
  }

  // ——— reCAPTCHA flow (real widget handles its own challenge) ———
  function recaptchaDone(ok: boolean) {
    setActivity({ kind: "recaptcha", phase: "done" });
    recordChallenge(ok);
    if (ok) {
      setStat("reCAPTCHA token received", "ok");
      pushLog("reCAPTCHA solved", "ok");
    } else {
      setStat("reCAPTCHA failed — retrying", "err");
      pushLog("reCAPTCHA failed", "err");
    }
    scheduleNext(ok);
  }

  // ——— hCaptcha flow (real widget handles its own challenge) ———
  function hcaptchaDone(ok: boolean) {
    setActivity({ kind: "hcaptcha", phase: "done" });
    recordChallenge(ok);
    if (ok) {
      setStat("hCaptcha token received", "ok");
      pushLog("hCaptcha solved", "ok");
    } else {
      setStat("hCaptcha failed — retrying", "err");
      pushLog("hCaptcha failed", "err");
    }
    scheduleNext(ok);
  }

  // ——— Cloudflare Turnstile ———
  function cloudflarePass() {
    setActivity({ kind: "cloudflare", phase: "done" });
    recordChallenge(true);
    setStat("Cloudflare verified — continuing", "ok");
    pushLog("Cloudflare Turnstile passed", "ok");
    scheduleNext(true);
  }

  const ch = activity.kind;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;

  const jobName =
    ch === "kbs"
      ? "Image Captcha"
      : ch === "recaptcha"
        ? "Recaptcha V2"
        : ch === "hcaptcha"
          ? "hCaptcha"
          : "Cloudflare Turnstile";

  const jobBid = ch === "recaptcha" ? "$0.10 per 1000 tasks" : "$0.40 per 1000 tasks";

  return (
    <div className="mode-work flex min-h-[100dvh] flex-col bg-canvas">
      {/* ═══ work-header (anti-captcha mode-work) ═══ */}
      <header className="app-bar sticky top-0 z-40 pt-safe">
        <div className="mx-auto flex w-full max-w-[820px] items-center gap-2 px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
              <ShieldCheck className="size-4" />
            </span>
            <div className="min-w-0">
              <p id="jobNameLabel" className="truncate text-[13px] font-extrabold leading-tight text-ink">
                {jobName}
              </p>
              <p className="truncate text-[10px] font-semibold text-ink-3">{jobBid}</p>
            </div>
          </div>

          {/* pause / resume — the ONLY work control */}
          <button
            onClick={togglePause}
            aria-label={paused ? "Resume" : "Pause"}
            className={`grid size-9 shrink-0 place-items-center rounded-xl border transition ${
              paused
                ? "border-success/40 bg-success/10 text-success"
                : "border-line bg-surface text-ink-2 hover:text-ink"
            }`}
          >
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </button>

          {/* settings */}
          <button
            onClick={() => setSettingsOpen((v) => !v)}
            aria-label="Settings"
            className={`grid size-9 shrink-0 place-items-center rounded-xl border transition ${
              settingsOpen ? "border-brand/40 bg-brand/10 text-brand" : "border-line bg-surface text-ink-2 hover:text-ink"
            }`}
          >
            <Settings className="size-4" />
          </button>

          {/* close */}
          <Link
            href={`/start?user=${encodeURIComponent(user)}`}
            onClick={() => {
              if (timerRef.current) clearTimeout(timerRef.current);
            }}
            aria-label="Stop working"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-2 transition hover:border-danger/30 hover:text-danger"
          >
            <X className="size-4" />
          </Link>
        </div>

        {/* timer / progress bar */}
        <div className="mx-auto w-full max-w-[820px] px-3 pb-2.5 sm:px-5">
          <div className="progressbar h-2.5 w-full overflow-hidden rounded-full bg-line">
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${
                statusTone === "ok" ? "bg-success" : statusTone === "err" ? "bg-danger" : "bg-brand-gradient"
              }`}
              style={{ width: `${paused ? 0 : Math.min(100, Math.max(6, accuracy))}%` }}
            />
          </div>
        </div>

        {/* settings sheet */}
        <AnimatePresence>
          {settingsOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-line bg-soft"
            >
              <div className="mx-auto max-w-[820px] px-3 py-3 sm:px-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <SettingChip label="Accuracy" value={`${accuracy}%`} tone="text-brand" />
                  <SettingChip label="Solved" value={String(correct)} tone="text-success" />
                  <SettingChip label="Wrong" value={String(wrong)} tone="text-danger" />
                </div>

                {/* ── localStorage controls ── */}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-3">
                    <Database className="size-3.5" /> Local storage
                  </span>
                  <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                    <SettingsToggle
                      label="Save progress"
                      on={settings.saveProgress}
                      onToggle={() =>
                        setSettings((s) => ({ ...s, saveProgress: !s.saveProgress }))
                      }
                    />
                    <SettingsToggle
                      label="Keep log"
                      on={settings.keepLog}
                      onToggle={() => setSettings((s) => ({ ...s, keepLog: !s.keepLog }))}
                    />
                    <button
                      onClick={resetSession}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-danger/5 px-3 py-1.5 text-[11px] font-bold text-danger transition hover:bg-danger/10"
                    >
                      <Trash2 className="size-3.5" /> Clear saved data
                    </button>
                  </div>
                </div>

                <p className="mt-2 text-right text-[10px] text-ink-3">
                  {settings.saveProgress
                    ? "Progress is saved in this browser (localStorage)."
                    : "Progress saving is off — nothing is stored."}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ═══ work area ═══ */}
      <div className="app-scroll mx-auto flex w-full max-w-[820px] flex-1 flex-col px-3 pb-4 pt-3 sm:px-5 sm:pb-6">
        {/* status strip */}
        <div
          className={`mb-3 flex items-center gap-2 rounded-2xl border px-4 py-2.5 shadow-soft transition-colors ${
            statusTone === "ok"
              ? "border-success/25 bg-success/10"
              : statusTone === "err"
                ? "border-danger/25 bg-danger/10"
                : statusTone === "warn"
                  ? "border-warning/25 bg-warning/10"
                  : "border-line bg-surface"
          }`}
        >
          <span
            className={`grid size-5 shrink-0 place-items-center ${
              statusTone === "ok"
                ? "text-success"
                : statusTone === "err"
                  ? "text-danger"
                  : statusTone === "warn"
                    ? "text-warning"
                    : "text-brand"
            }`}
          >
            {statusTone === "ok" ? (
              <CheckCircle2 className="size-4" />
            ) : statusTone === "err" ? (
              <XCircle className="size-4" />
            ) : statusTone === "warn" ? (
              <AlertTriangle className="size-4" />
            ) : (
              <Info className="size-4" />
            )}
          </span>
          <span
            className={`min-w-0 flex-1 truncate text-sm font-medium ${
              statusTone === "ok"
                ? "text-success"
                : statusTone === "err"
                  ? "text-danger"
                  : statusTone === "warn"
                    ? "text-warning"
                    : "text-ink-2"
            }`}
          >
            {paused ? "Paused — press play to resume." : status}
          </span>
        </div>

        {/* center column */}
        <div className="flex flex-1 items-start justify-center">
          <div className="w-full max-w-[560px]">
            {paused ? (
              <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-line bg-surface py-16 text-center shadow-card">
                <span className="grid size-14 place-items-center rounded-2xl bg-success/10 text-success">
                  <Play className="size-6" />
                </span>
                <p className="text-sm font-bold text-ink">Paused</p>
                <p className="max-w-xs text-xs text-ink-3">
                  No tasks will be sent while paused. Press play to receive work.
                </p>
                <button
                  onClick={togglePause}
                  className="mt-2 inline-flex items-center gap-2 rounded-2xl bg-brand-gradient px-8 py-3 text-sm font-bold text-white shadow-glow ring-focus transition hover:brightness-110 active:scale-[0.98]"
                >
                  <Play className="size-4" /> Play
                </button>
              </div>
            ) : (
              <>
                {/* ═══ CAPTCHA AREA ═══ */}
                {ch === "kbs" && (
                  <KbsSolverView
                    key={`kbs-${taskSeq}`}
                    act={activity}
                    onTile={(i) =>
                      setActivity((prev) => {
                        if (prev.kind !== "kbs" || prev.locked || prev.loading) return prev;
                        const sel = new Set(prev.selected);
                        if (sel.has(i)) sel.delete(i);
                        else sel.add(i);
                        return { ...prev, selected: sel };
                      })
                    }
                    onVerify={verifyKbs}
                    onSkip={() => {
                      pushLog("Skipped captcha", "warn");
                      scheduleNext(false);
                    }}
                  />
                )}

                {ch === "recaptcha" && (
                  <RecaptchaPanel key={`recap-${taskSeq}`} onDone={recaptchaDone} />
                )}

                {ch === "hcaptcha" && (
                  <HcaptchaPanel key={`hcap-${taskSeq}`} onDone={hcaptchaDone} />
                )}

                {ch === "cloudflare" && (
                  <CloudflarePanel key={`cf-${taskSeq}`} onPass={cloudflarePass} />
                )}
              </>
            )}

            {/* session log */}
            <details className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-soft" open={false}>
              <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-ink-3 [&::-webkit-details-marker]:hidden">
                <span>Session log</span>
                <span className="rounded-full bg-soft px-2 py-0.5 text-[10px] font-extrabold text-ink-2">{log.length}</span>
              </summary>
              <div className="max-h-40 overflow-y-auto border-t border-line px-4 py-3 font-mono text-[11px] leading-relaxed">
                {log.length === 0 ? (
                  <div className="text-ink-3">No events.</div>
                ) : (
                  log.map((e, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="shrink-0 text-ink-3">[{e.t}]</span>
                      <span className={e.k === "ok" ? "text-success" : e.k === "err" ? "text-danger" : e.k === "warn" ? "text-warning" : "text-ink-2"}>
                        {e.m}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* ═══ work-footer stats ═══ */}
      <div className="border-t border-line bg-surface/92 backdrop-blur-xl">
        <div className="mx-auto grid max-w-[820px] grid-cols-4 gap-1 px-3 pb-bottombar pt-2 sm:px-5 lg:pb-2">
          <FooterStat title="Captchas" value={String(correct + wrong)} />
          <FooterStat title="V3 Score" value={v3Score} />
          <FooterStat title="Balance" value={`$${(balance / 100).toFixed(4)}`} />
          <FooterStat title="TOP Position" value="∞/5000" />
        </div>
      </div>

      {/* ── mobile bottom nav ── */}
      <nav className="inset-b-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/92 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-[680px] items-stretch px-2 pb-safe">
          <BottomTab href="/work" icon={ShieldCheck} label="Work" active />
          <BottomTab href="/start" icon={Zap} label="Start" />
          <BottomTab href="/dashboard" icon={Gauge} label="Dashboard" />
          <BottomTab href="/start" icon={LogOut} label="Exit" />
        </div>
      </nav>
    </div>
  );
}

function SettingChip({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-surface px-3.5 py-2.5">
      <span className="text-[11px] font-bold uppercase tracking-wide text-ink-3">{label}</span>
      <span className={`font-mono text-sm font-extrabold ${tone}`}>{value}</span>
    </div>
  );
}

function SettingsToggle({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
        on ? "border-brand/30 bg-brand/10 text-brand" : "border-line bg-surface text-ink-3 hover:text-ink-2"
      }`}
    >
      <span
        className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-line-strong"}`}
      >
        <span
          className={`absolute top-0.5 size-3 rounded-full bg-white shadow transition-all ${
            on ? "left-[0.9rem]" : "left-0.5"
          }`}
        />
      </span>
      {label}
    </button>
  );
}

function FooterStat({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl px-1 py-1.5 text-center">
      <span className="text-[9px] font-bold uppercase tracking-wide text-ink-3">{title}</span>
      <span className="font-mono text-[13px] font-extrabold leading-tight text-ink">{value}</span>
    </div>
  );
}

function BottomTab({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: typeof ShieldCheck;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-bold transition-colors ${
        active ? "text-brand" : "text-ink-3 hover:text-ink-2"
      }`}
    >
      <span className={`grid size-7 place-items-center rounded-lg ${active ? "bg-brand/10" : ""}`}>
        <Icon className="size-[18px]" />
      </span>
      {label}
    </Link>
  );
}

/* ═══════════ KB-S solver (a.html exact structure) ═══════════ */
function KbsSolverView({
  act,
  onTile,
  onVerify,
  onSkip,
}: {
  act: Extract<Activity, { kind: "kbs" }>;
  onTile: (i: number) => void;
  onVerify: () => void;
  onSkip: () => void;
}) {
  const { round, loading } = act;
  const tgtCount = round ? round.tiles.filter((t) => t.isTarget).length : 0;
  return (
    <div className="captcha-solver overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
      {loading || !round ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <div className="relative grid size-12 place-items-center">
            <span className="absolute inset-0 rounded-full bg-brand/10 animate-ping" />
            <Loader2 className="size-6 animate-spin text-brand" />
          </div>
          <span className="text-sm font-medium text-ink-2">Loading captcha…</span>
        </div>
      ) : (
        <>
          {/* .comment-row — the target prompt */}
          <div className="flex flex-col items-center gap-2 px-4 pb-4 pt-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-brand">
              <ShieldCheck className="size-3" /> Tile challenge
            </span>
            <p className="comment-row decrease-comment-xs text-center text-base font-extrabold leading-snug text-ink">
              Find object &quot;{round.targetLabel}&quot;
            </p>
          </div>

          {/* .oldsolver — single composed .gr-image with 9 clickable .recaptcha-square overlays */}
          <div className="oldsolver relative mx-auto" style={{ width: 460, maxWidth: "100%" }}>
            {round.gridDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="gr-image block w-full"
                src={round.gridDataUrl}
                alt="captcha"
                draggable={false}
                style={{ aspectRatio: "1/1" }}
              />
            )}
            <div className="absolute inset-0 grid grid-cols-3">
              {round.tiles.map((t) => {
                const sel = act.selected.has(t.index);
                return (
                  <button
                    key={t.index}
                    onClick={() => onTile(t.index)}
                    disabled={act.locked}
                    aria-label={`tile ${t.index}`}
                    aria-pressed={sel}
                    className={`recaptcha-square relative transition active:scale-[0.99] ${sel ? "selected" : ""}`}
                  >
                    {sel && (
                      <span className="absolute inset-0 grid place-items-center bg-emerald-400/30">
                        <svg viewBox="0 0 24 24" className="size-9 text-emerald-600 drop-shadow" fill="none" stroke="currentColor" strokeWidth={4}>
                          <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* action row */}
          <div className="px-4 pb-4 pt-4 text-center">
            <div className="mb-3 flex items-center justify-center gap-3 text-[11px] font-semibold text-ink-3">
              <span className="inline-flex items-center gap-1">
                <Zap className="size-3.5 text-warning" /> {tgtCount} matching tile{tgtCount > 1 ? "s" : ""}
              </span>
              <span className="size-1 rounded-full bg-line-strong" />
              <span>selected {act.selected.size}</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button onClick={onSkip} disabled={act.locked} className="btn btn-default text-sm disabled:opacity-50">
                <RefreshCw className="size-4" /> Skip
              </button>
              <button
                onClick={onVerify}
                disabled={act.locked}
                className="btn btn-submit text-sm shadow-glow disabled:opacity-50"
                style={{ borderRadius: 9, padding: "8px 30px" }}
              >
                Submit
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ═══════════ reCAPTCHA v2 — REAL widget (google.com/recaptcha) ═══════════
 * Embeds the official Google reCAPTCHA v2 checkbox widget via explicit
 * rendering. Google renders its own checkbox + image/audio challenge and calls
 * `callback` with a token on success. We reset on error/expiry so a fresh
 * challenge appears without a page reload.
 */
function RecaptchaPanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const settledRef = useRef(false); // fires at most once per panel instance
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "verified" | "error">("loading");
  const [message, setMessage] = useState("Loading reCAPTCHA…");

  useEffect(() => {
    if (!RECAPTCHA_CONFIGURED) return;
    let cancelled = false;
    const settle = (ok: boolean) => {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      onDone(ok);
    };
    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    (async () => {
      try {
        const g = await waitForRecaptcha();
        if (cancelled || !containerRef.current || !g) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load reCAPTCHA. Check your connection and retry.");
          }
          return;
        }

        widgetIdRef.current = g.render(containerRef.current, {
          sitekey: RECAPTCHA_SITEKEY,
          theme: "light",
          size: "normal",
          callback: () => {
            setStatus("verified");
            setMessage("Success! Verifying…");
            later(() => settle(true), 600);
          },
          "error-callback": () => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage("reCAPTCHA error — please retry.");
            later(() => {
              if (cancelled) return;
              if (widgetIdRef.current !== null && window.grecaptcha) {
                window.grecaptcha.reset(widgetIdRef.current);
              }
              setStatus("ready");
              setMessage("Please verify you are human.");
            }, 1200);
          },
          "expired-callback": () => {
            if (settledRef.current) return;
            setStatus("ready");
            setMessage("Challenge expired — please verify again.");
          },
        });

        setStatus("ready");
        setMessage("Please verify you are human.");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load reCAPTCHA. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true; // blocks any in-flight delayed callback from this panel
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      widgetIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!RECAPTCHA_CONFIGURED) {
    return <WidgetNotConfigured provider="reCAPTCHA" envVar="NEXT_PUBLIC_RECAPTCHA_SITEKEY" />;
  }

  return (
    <div className="g-recaptcha-wrap">
      <div className="g-recaptcha-head">
        <RecaptchaBadge />
        <span className="g-recaptcha-head-label">reCAPTCHA</span>
      </div>

      {/* REAL reCAPTCHA widget mounts here */}
      <div className="g-recaptcha-mount">
        <div ref={containerRef} className="g-recaptcha-slot" />
      </div>

      <p
        className={`g-recaptcha-status${
          status === "error" ? " g-recaptcha-status-error" : status === "verified" ? " g-recaptcha-status-ok" : ""
        }`}
      >
        {message}
      </p>
    </div>
  );
}

/** Shown when a real sitekey is missing for a widget. */
function WidgetNotConfigured({ provider, envVar }: { provider: string; envVar: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-6 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-2xl bg-warning/15 text-warning">
        <AlertTriangle className="size-5" />
      </span>
      <p className="text-sm font-bold text-ink">{provider} not configured</p>
      <p className="max-w-xs text-xs leading-relaxed text-ink-2">
        Set <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">{envVar}</code> in{" "}
        <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">.env.local</code> to enable
        real {provider} challenges. Test keys are intentionally disabled.
      </p>
    </div>
  );
}

function RecaptchaBadge() {  return (
    <svg viewBox="0 0 48 48" className="g-recaptcha-badge" aria-hidden>
      <path
        fill="#4285f4"
        d="M24 4c-6.3 0-11.9 3-15.5 7.6L4 7v14h14l-6-6a14 14 0 0 1 12-6.6c6.2 0 11.5 4 13.4 9.6l5.4-2A20 20 0 0 0 24 4z"
      />
      <path
        fill="#1a73e8"
        d="M44 14h-4.7l-5.4 2c.1.6.1 1.3.1 2a14 14 0 0 1-22 11.5l-5.5 2.1A20 20 0 0 0 44 24c0-1.4-.1-2.7-.4-4z"
      />
      <path fill="#4285f4" d="M4 27v14h14l-5-5a20 20 0 0 1-9-9z" />
    </svg>
  );
}

/* ═══════════ hCaptcha — REAL widget (js.hcaptcha.com) ═══════════
 * Embeds the official hCaptcha widget via explicit rendering. The widget
 * renders its own checkbox + challenge (image/audio) and calls `callback`
 * with a token on success. We reset it on failure/expiry so a fresh challenge
 * appears without a page reload.
 */
function HcaptchaPanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "verified" | "error">("loading");
  const [message, setMessage] = useState("Loading hCaptcha…");

  useEffect(() => {
    if (!HCAPTCHA_CONFIGURED) return;
    let cancelled = false;
    const settle = (ok: boolean) => {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      onDone(ok);
    };
    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    (async () => {
      try {
        const h = await waitForHcaptcha();
        if (cancelled || !containerRef.current || !h) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load hCaptcha. Check your connection and retry.");
          }
          return;
        }

        widgetIdRef.current = h.render(containerRef.current, {
          sitekey: HCAPTCHA_SITEKEY,
          theme: "light",
          size: "normal",
          callback: () => {
            setStatus("verified");
            setMessage("Success! Verifying…");
            later(() => settle(true), 600);
          },
          "error-callback": () => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage("hCaptcha error — please retry.");
            later(() => {
              if (cancelled) return;
              if (widgetIdRef.current && window.hcaptcha) window.hcaptcha.reset(widgetIdRef.current);
              setStatus("ready");
              setMessage("Please verify you are human.");
            }, 1200);
          },
          "expired-callback": () => {
            if (settledRef.current) return;
            setStatus("ready");
            setMessage("Challenge expired — please verify again.");
          },
        });

        setStatus("ready");
        setMessage("Please verify you are human.");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load hCaptcha. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      if (widgetIdRef.current && window.hcaptcha) {
        try {
          window.hcaptcha.remove(widgetIdRef.current);
        } catch {
          /* ignore */
        }
      }
      widgetIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!HCAPTCHA_CONFIGURED) {
    return <WidgetNotConfigured provider="hCaptcha" envVar="NEXT_PUBLIC_HCAPTCHA_SITEKEY" />;
  }

  return (
    <div className="hcaptcha-card">
      <div className="hcaptcha-header">
        <div className="hcaptcha-header-left">
          <HcaptchaLogo />
          <span className="hcaptcha-brand-name">hCaptcha</span>
        </div>
        <div className="hcaptcha-header-links">
          <a href="https://www.hcaptcha.com/privacy" target="_blank" rel="noreferrer" className="hidden sm:inline">
            Privacy
          </a>
          <a href="https://www.hcaptcha.com/terms" target="_blank" rel="noreferrer" className="hidden sm:inline">
            Terms
          </a>
          <span aria-hidden>🌐</span>
        </div>
      </div>

      {/* REAL hCaptcha widget mounts here */}
      <div className="flex min-h-[96px] items-center justify-center px-5 py-5">
        <div ref={containerRef} className="hcaptcha-slot" />
      </div>

      <p
        className={`hcaptcha-widget-status ${
          status === "error" ? "text-[#e5484d]" : status === "verified" ? "text-[#22a06b]" : "text-slate-400"
        }`}
      >
        {message}
      </p>
    </div>
  );
}

function HcaptchaLogo() {
  return (
    <svg viewBox="0 0 32 32" className="hcaptcha-logo" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="6" fill="#0074BF" />
      <path
        d="M11 8.5v4.2c.9-.9 2.1-1.5 3.6-1.5 2.9 0 4.6 1.9 4.6 4.8v6.5h-3.4v-6c0-1.6-.8-2.5-2.2-2.5-1.5 0-2.6 1-2.6 2.9v5.6H7.6V8.5H11z"
        fill="#fff"
      />
    </svg>
  );
}

/* ═══════════ Cloudflare Turnstile — REAL widget ═══════════
 * Embeds the official Turnstile widget via explicit rendering. Cloudflare
 * renders its own checkbox/challenge (in an iframe) and calls `callback` with a
 * token on success. We reset on error/expiry so a fresh challenge can run.
 */
function CloudflarePanel({ onPass }: { onPass: () => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "verified" | "error">("loading");
  const [message, setMessage] = useState("Loading Turnstile…");

  useEffect(() => {
    if (!TURNSTILE_CONFIGURED) return;
    let cancelled = false;
    const settle = () => {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      onPass();
    };
    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    (async () => {
      try {
        const t = await waitForTurnstile();
        if (cancelled || !containerRef.current || !t) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load Turnstile. Check your connection and retry.");
          }
          return;
        }

        widgetIdRef.current = t.render(containerRef.current, {
          sitekey: TURNSTILE_SITEKEY,
          theme: "light",
          size: "normal",
          callback: () => {
            setStatus("verified");
            setMessage("Success! Token received.");
            later(settle, 600);
          },
          "error-callback": () => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage("Turnstile error — please retry.");
            later(() => {
              if (cancelled) return;
              if (widgetIdRef.current && window.turnstile) window.turnstile.reset(widgetIdRef.current);
              setStatus("ready");
              setMessage("Verify you are human.");
            }, 1400);
          },
          "expired-callback": () => {
            if (settledRef.current) return;
            setStatus("ready");
            setMessage("Challenge expired — please verify again.");
          },
        });

        setStatus("ready");
        setMessage("Verify you are human.");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load Turnstile. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          /* ignore */
        }
      }
      widgetIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!TURNSTILE_CONFIGURED) {
    return <WidgetNotConfigured provider="Cloudflare Turnstile" envVar="NEXT_PUBLIC_TURNSTILE_SITEKEY" />;
  }

  return (
    <div className="turnstile-card">
      <div className="turnstile-head">
        <CloudflareLogo />
        <span className="turnstile-brand">CLOUDFLARE</span>
        <span className="turnstile-name">Turnstile</span>
      </div>

      {/* REAL Turnstile widget mounts here */}
      <div className="turnstile-mount">
        <div ref={containerRef} className="turnstile-slot" />
      </div>

      <p
        className={`turnstile-status${
          status === "error" ? " turnstile-status-error" : status === "verified" ? " turnstile-status-ok" : ""
        }`}
      >
        {message}
      </p>
    </div>
  );
}

function CloudflareLogo() {
  return (
    <svg viewBox="0 0 96 42" className="h-[22px] w-auto" aria-hidden>
      <path
        fill="#f6821f"
        d="M62.6 26.6c.7-2.3-.5-4.4-2.7-4.9-1.1-.3-2.3-.1-3.3.5-.7-2.3-2.8-3.9-5.2-3.9-1.4 0-2.7.5-3.7 1.5-.9-.8-2.1-1.3-3.4-1.3-2.9 0-5.2 2.3-5.2 5.2 0 .3 0 .6.1.9h23.9c.3-1.3-.1-2.5-.5-3z"
      />
      <path
        fill="#fbad41"
        d="M74.3 22.9c-.2-.8-.8-1.3-1.6-1.3-.3 0-.6.1-.9.2-.5-1.5-1.9-2.6-3.6-2.6-1 0-1.9.4-2.6 1.1-.4-.3-.9-.5-1.5-.5-1.7 0-3.1 1.4-3.1 3.1 0 .2 0 .5.1.7h17.4c.2-.9-.1-1.8-.6-2.6-.2.6-.6 1.2-1.1 1.6-.7.1-1.4.2-2.1.2h-.4z"
      />
    </svg>
  );
}

