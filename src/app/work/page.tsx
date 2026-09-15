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
import { AWS_WAF_CAPTCHA_CONFIGURED } from "@/lib/awswaf";
import { HCAPTCHA_CONFIGURED } from "@/lib/hcaptcha";
import { RECAPTCHA_CONFIGURED } from "@/lib/recaptcha";
import { TURNSTILE_CONFIGURED } from "@/lib/turnstile";
import { AwsWafPanel, HcaptchaPanel, RecaptchaPanel, TurnstilePanel } from "@/components/captcha/panels";
import { SetupRequiredPanel } from "@/components/captcha/setup-required-panel";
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

type ChallengeKind = "kbs" | "recaptcha" | "hcaptcha" | "cloudflare" | "awswaf";

type Activity =
  | { kind: "kbs"; round: Round | null; selected: Set<number>; locked: boolean; loading: boolean }
  | { kind: "recaptcha"; phase: "widget" | "done" }
  | { kind: "hcaptcha"; phase: "widget" | "done" }
  | { kind: "cloudflare"; phase: "widget" | "done" }
  | { kind: "awswaf"; phase: "widget" | "done" }
  | { kind: "setup"; missing: string[] };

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
  // The KBS image captcha is the FIRST task on page load. After that every
  // task is a real challenge (Turnstile / reCAPTCHA / hCaptcha / AWS WAF).
  // When none of those are configured we do NOT silently re-serve the image
  // captcha — we show an explicit setup notice instead.
  // Last dealt challenge — used to avoid showing the same one twice in a row.
  const lastChallengeRef = useRef<ChallengeKind | null>(null);
  // Guards the "no challenge configured" warning so it is handled once.
  const noChallengeNotifiedRef = useRef(false);
  // Synchronous re-entry guard: `setActivity` is async, so a rapid double
  // click on Submit/Skip could otherwise schedule two tasks for one round.
  const resolvingRef = useRef(false);
  // Guards the initial auto-start so dev StrictMode's double effect run cannot
  // fetch the first image captcha twice.
  const bootRef = useRef(false);
  // Bumped for every task so consecutive same-kind challenges remount cleanly.
  const [taskSeq, setTaskSeq] = useState(0);
  const dealChallenge = useCallback(
    (kind: Exclude<ChallengeKind, "kbs" | "setup">) => {
      lastChallengeRef.current = kind;
      resolvingRef.current = false; // a fresh task may be resolved again
      setTaskSeq((n) => n + 1);
      setActivity(
        kind === "cloudflare"
          ? { kind: "cloudflare", phase: "widget" }
          : kind === "hcaptcha"
            ? { kind: "hcaptcha", phase: "widget" }
            : kind === "awswaf"
              ? { kind: "awswaf", phase: "widget" }
              : { kind: "recaptcha", phase: "widget" },
      );
    },
    [],
  );

  const loadKbs = useCallback(
    async (auto = false) => {
      if (auto && pausedRef.current) return;
      busyRef.current = true;
      resolvingRef.current = false; // a fresh round may be resolved again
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
    // React dev StrictMode mounts effects twice — guard so the initial image
    // captcha is fetched exactly once.
    if (bootRef.current) return;
    bootRef.current = true;
    if (boot && (boot.stats.total > 0 || boot.stats.balance > 0)) {
      pushLog(
        `Restored saved progress — ${boot.stats.correct} solved, $${(boot.stats.balance / 100).toFixed(4)}`,
        "ok",
      );
    }
    setStat("Waiting for tasks…");
    pushLog("Worker online — waiting for tasks", "ok");
    void loadKbs(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // keep pause state in a ref so the scheduling timer always sees the truth
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // ── Task scheduler ──────────────────────────────────────────────
  // Only challenges with a real configured sitekey are dealt — no test keys,
  // no auto-pass. If nothing is configured we stop and show a setup notice
  // instead of looping on the image captcha forever.
  function scheduleNext(wasCorrect: boolean) {
    solvedRef.current += 1;
    // Never stack timers: a pending task is replaced by the newer one, so a
    // duplicate resolve cannot queue two challenges back to back.
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (pausedRef.current) return;

      const all: Exclude<ChallengeKind, "kbs" | "setup">[] = ["cloudflare", "recaptcha", "hcaptcha", "awswaf"];
      const available = all.filter((k) =>
        k === "cloudflare"
          ? TURNSTILE_CONFIGURED
          : k === "recaptcha"
            ? RECAPTCHA_CONFIGURED
            : k === "hcaptcha"
              ? HCAPTCHA_CONFIGURED
              : AWS_WAF_CAPTCHA_CONFIGURED,
      );

      if (available.length === 0) {
        // No real challenge is configured. Do NOT keep re-serving the image
        // captcha (that was the loop); surface an actionable setup state once.
        const missing = [
          "NEXT_PUBLIC_TURNSTILE_SITEKEY",
          "NEXT_PUBLIC_RECAPTCHA_SITEKEY",
          "NEXT_PUBLIC_HCAPTCHA_SITEKEY",
          "NEXT_PUBLIC_AWS_WAF_CAPTCHA_URL + NEXT_PUBLIC_AWS_WAF_CAPTCHA_API_KEY",
        ];
        setActivity({ kind: "setup", missing });
        setStat("No captcha provider configured — add real keys in .env.local", "err");
        if (!noChallengeNotifiedRef.current) {
          noChallengeNotifiedRef.current = true;
          pushLog("No real challenge configured — add a sitekey in .env.local", "err");
        }
        return;
      }
      noChallengeNotifiedRef.current = false;

      // weighted so Turnstile & reCAPTCHA lead, hCaptcha & AWS WAF follow
      const weighted = [
        ...available.filter((k) => k === "cloudflare").flatMap((k) => [k, k, k, k]),
        ...available.filter((k) => k === "recaptcha").flatMap((k) => [k, k, k, k]),
        ...available.filter((k) => k === "hcaptcha").flatMap((k) => [k, k]),
        ...available.filter((k) => k === "awswaf").flatMap((k) => [k, k]),
      ];
      const options = weighted.filter((k) => k !== lastChallengeRef.current);
      const pool = options.length > 0 ? options : weighted;
      const pick = pool[Math.floor(RNG() * pool.length)];

      setStat(
        pick === "cloudflare"
          ? "Cloudflare Turnstile verification…"
          : pick === "hcaptcha"
            ? "hCaptcha challenge…"
            : pick === "awswaf"
              ? "AWS WAF CAPTCHA challenge…"
              : "Google reCAPTCHA challenge…",
        "warn",
      );
      if (pick === "cloudflare") {
        dealChallenge("cloudflare");
        pushLog("Cloudflare Turnstile appeared", "warn");
      } else if (pick === "hcaptcha") {
        dealChallenge("hcaptcha");
        pushLog("hCaptcha appeared", "warn");
      } else if (pick === "awswaf") {
        dealChallenge("awswaf");
        pushLog("AWS WAF CAPTCHA appeared", "warn");
      } else {
        dealChallenge("recaptcha");
        pushLog("Google reCAPTCHA appeared", "warn");
      }
    }, wasCorrect ? 700 : 2000);
  }

  /** play/pause — when resuming with no active round, pull a fresh task */
  function togglePause() {
    // Compute the next state outside the updater: scheduling a task from
    // inside a state updater is a side effect that can fire more than once.
    const next = !paused;
    setPaused(next);

    if (next) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setStat("Paused — press play to receive tasks.", "warn");
      pushLog("Paused by worker", "warn");
      return;
    }

    setStat("Resumed — waiting for tasks…", "info");
    pushLog("Resumed by worker", "ok");
    const a = activity;
    // resume the in-flight KBS round, otherwise schedule the next task
    if (a.kind === "kbs" && (a.round || a.loading)) return;
    if (a.kind === "setup") {
      setActivity({ kind: "kbs", round: null, selected: new Set(), locked: false, loading: true });
      void loadKbs(true);
      return;
    }
    scheduleNext(true);
  }

  function verifyKbs() {
    const a = activity;
    if (a.kind !== "kbs" || a.locked || a.loading || !a.round) return;
    // `setActivity` is async, so guard re-entry synchronously — otherwise a
    // fast double click submits the same round twice and queues two tasks.
    if (resolvingRef.current) return;
    resolvingRef.current = true;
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

  // ——— AWS WAF CAPTCHA ———
  function awsWafDone(ok: boolean) {
    setActivity({ kind: "awswaf", phase: "done" });
    recordChallenge(ok);
    if (ok) {
      setStat("AWS WAF token received", "ok");
      pushLog("AWS WAF CAPTCHA solved", "ok");
    } else {
      setStat("AWS WAF CAPTCHA failed — retrying", "err");
      pushLog("AWS WAF CAPTCHA failed", "err");
    }
    scheduleNext(ok);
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
          : ch === "awswaf"
            ? "AWS WAF Captcha"
            : ch === "setup"
              ? "Setup required"
              : "Cloudflare Turnstile";

  const jobBid =
    ch === "recaptcha" ? "$0.10 per 1000 tasks" : ch === "awswaf" ? "$0.20 per 1000 tasks" : "$0.40 per 1000 tasks";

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
                      if (resolvingRef.current) return;
                      resolvingRef.current = true;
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
                  <TurnstilePanel key={`cf-${taskSeq}`} onPass={cloudflarePass} />
                )}

                {ch === "awswaf" && (
                  <AwsWafPanel key={`awswaf-${taskSeq}`} onDone={awsWafDone} />
                )}

                {ch === "setup" && <SetupRequiredPanel missing={activity.kind === "setup" ? activity.missing : []} />}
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

