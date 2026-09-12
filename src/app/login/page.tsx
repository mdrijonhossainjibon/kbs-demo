"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Globe, Loader2, Lock, ShieldCheck, User, Wallet, Zap } from "lucide-react";
import { LogoMark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { FadeIn } from "@/components/fade-in";
import { composeGrid } from "@/lib/compose-grid";

interface CellData {
  index: number; // 1..9 — matches .captcha-widget .cell mapping in kbl.content.ts
  cat: string;
  label: string;
  url: string;
  hasTarget: boolean;
}

interface KblRound {
  targetLabel: string;
  targetCount: number;
  cells: CellData[];
  gridDataUrl: string; // single composed base64 → .grid-wrap img.gr-image
}

const perks = [
  { icon: Zap, title: "Earn in seconds", desc: "Micro-tasks pay instantly." },
  { icon: Wallet, title: "Crypto payouts", desc: "Withdraw to BTC/ETH/USDT anytime." },
  { icon: ShieldCheck, title: "Trusted platform", desc: "Serving solvers since 2007." },
  { icon: Globe, title: "Global community", desc: "250K+ workers, 140 countries." },
];

/** ═══ EXACT kolotibablo KB Login captcha (2-step) — premium Captask shell ═══ */
export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [step, setStep] = useState<"credentials" | "captcha">("credentials");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // captcha stage: "grid1" (quick 3×3, select optional) → "grid2" (real check)
  const [captchaStage, setCaptchaStage] = useState<"grid1" | "grid2">("grid1");
  const [round, setRound] = useState<KblRound | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<"correct" | "incorrect" | null>(null);

  /** load the 3×3 grid round for the given stage */
  const loadGrid = useCallback(async () => {
    setLoading(true);
    setLocked(false);
    setSelected(new Set());
    setResult(null);
    setRound(null);
    try {
      const res = await fetch("/api/kbs/round", { cache: "no-store" });
      if (!res.ok) throw new Error("round");
      const r = await res.json();
      const cells = (r.tiles as Array<{ index: number; cat: string; label: string; url: string; isTarget: boolean }>)
        .map((t) => ({ index: t.index, cat: t.cat, label: t.label, url: t.url, hasTarget: t.isTarget }))
        .sort((a, b) => a.index - b.index);
      const gridDataUrl = await composeGrid(cells.map((c) => c.url));
      if (!gridDataUrl) throw new Error("compose");
      setRound({ targetLabel: r.targetLabel, targetCount: r.targetCount, cells, gridDataUrl });
    } catch {
      setError("Captcha load failed — try again.");
      setStep("credentials");
    } finally {
      setLoading(false);
    }
  }, []);

  /** reset the whole captcha gate to stage 1 (fresh first 3×3 grid) */
  const resetCaptcha = useCallback(() => {
    setCaptchaStage("grid1");
    setRound(null);
    setSelected(new Set());
    setLocked(false);
    setResult(null);
    void loadGrid();
  }, [loadGrid]);

  /** STEP 1 — credentials → go to STEP 2 (captcha) on same page */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password.trim()) {
      setError("Please enter username and password.");
      return;
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStep("captcha");
      resetCaptcha();
    }, 450);
  }

  // .captcha-widget .cell toggle (1-based)
  function toggleCell(n: number) {
    if (locked) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  }

  /**
   * Stage 1: tile selection is optional — "Next" always advances to stage 2.
   * Stage 2: real check — correct → login; wrong → restart from stage 1.
   */
  function verifyGrid() {
    if (!round || locked) return;

    if (captchaStage === "grid1") {
      setCaptchaStage("grid2");
      void loadGrid();
      return;
    }

    const chosen = new Set(selected);
    const correct = new Set(round.cells.filter((c) => c.hasTarget).map((c) => c.index));
    const ok = chosen.size === correct.size && [...chosen].every((i) => correct.has(i));
    setLocked(true);
    if (!ok) {
      setResult("incorrect");
      setTimeout(() => resetCaptcha(), 1600);
      return;
    }
    setResult("correct");
    setTimeout(() => router.push(`/start?user=${encodeURIComponent(username.trim())}`), 900);
  }

  return (
    <div className="relative flex min-h-screen items-stretch bg-canvas">
      {/* ── left brand panel (desktop) ── */}
      <div className="relative hidden w-[46%] overflow-hidden lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0b1533] via-[#112a6e] to-[#5b2fc0]" />
        {/* animated aurora blobs */}
        <div className="pointer-events-none absolute -right-32 -top-24 size-[28rem] rounded-full bg-sky-500/25 blur-3xl animate-float-slow" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 size-[26rem] rounded-full bg-violet-500/30 blur-3xl animate-float-slower" />
        <div className="pointer-events-none absolute left-1/3 top-1/2 size-72 rounded-full bg-brand/25 blur-3xl" />
        {/* dot grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{ backgroundImage: "radial-gradient(circle at 30% 30%, #ffffff66 1px, transparent 1px)", backgroundSize: "24px 24px" }}
        />
        {/* subtle top sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoMark />
            <span className="text-xl font-extrabold tracking-tight text-white">
              Capa<span className="text-sky-300">task</span>
            </span>
          </Link>

          <div>
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white/85 backdrop-blur">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-live" /> Live earnings platform
              </span>
              <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.12] tracking-tight text-white xl:text-[2.75rem]">
                Turn spare minutes into{" "}
                <span className="bg-gradient-to-r from-sky-300 to-violet-300 bg-clip-text text-transparent">real rewards</span>.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
                Solve quick human-verification tasks, build accuracy and cash out to crypto — anytime, from anywhere.
              </p>
            </FadeIn>

            <FadeIn delay={0.1}>
              <div className="mt-8 grid grid-cols-2 gap-3">
                {perks.map((p) => (
                  <motion.div
                    key={p.title}
                    whileHover={{ y: -3 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur transition-colors hover:border-white/25 hover:bg-white/[0.1]"
                  >
                    <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-white">
                      <p.icon className="size-4" />
                    </span>
                    <p className="mt-2.5 text-sm font-bold text-white">{p.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/60">{p.desc}</p>
                  </motion.div>
                ))}
              </div>
            </FadeIn>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium text-white/55">
            <span>250K+ workers</span>
            <span className="size-1 rounded-full bg-white/25" />
            <span>184M+ tasks solved</span>
            <span className="size-1 rounded-full bg-white/25" />
            <span>140 countries</span>
          </div>
        </div>
      </div>

      {/* ── right auth panel ── */}
      <div className="relative flex flex-1 flex-col overflow-y-auto">
        {/* ambient glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-28 left-1/2 size-80 -translate-x-1/2 rounded-full bg-brand/15 blur-3xl" />
          <div className="absolute bottom-0 right-0 size-72 translate-x-1/3 translate-y-1/3 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        {/* top bar */}
        <div className="relative z-10 flex items-center justify-between px-5 py-4 pt-safe sm:px-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 transition hover:text-ink lg:hidden">
            <LogoMark /> Capa<span className="text-brand">task</span>
          </Link>
          <Link href="/" className="hidden items-center gap-1.5 text-sm font-semibold text-ink-2 transition hover:text-ink lg:inline-flex">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
          <ThemeToggle />
        </div>

        <div className="relative z-10 flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-6">
          <div className="w-full max-w-[420px]">
            {step === "credentials" ? (
              /* ══════ STEP 1 — USERNAME + PASSWORD ══════ */
              <FadeIn>
                <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line/80 bg-surface/95 shadow-card backdrop-blur-xl">
                  {/* top accent line */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
                  <div className="p-6 sm:p-7">
                    <div className="mb-6">
                      <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-brand">
                        <ShieldCheck className="size-3.5" /> Secure worker access
                      </span>
                      <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-[26px]">
                        {mode === "login" ? "Welcome back" : "Create your account"}
                      </h2>
                      <p className="mt-1.5 text-sm text-ink-2">
                        {mode === "login"
                          ? "Sign in to continue earning."
                          : "Free forever. Start earning in under a minute."}
                      </p>
                    </div>

                    {/* toggle login / register */}
                    <div className="relative mb-5 grid grid-cols-2 gap-1 rounded-xl border border-line bg-soft p-1">
                      {(["login", "register"] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => { setMode(m); setError(""); }}
                          className={`relative z-10 rounded-lg py-1.5 text-[13px] font-bold transition-colors duration-200 ${
                            mode === m ? "text-ink" : "text-ink-3 hover:text-ink-2"
                          }`}
                        >
                          {mode === m && (
                            <motion.span
                              layoutId="auth-tab"
                              transition={{ type: "spring", stiffness: 420, damping: 32 }}
                              className="absolute inset-0 -z-10 rounded-lg bg-surface shadow-soft"
                            />
                          )}
                          {m === "login" ? "Sign in" : "Register"}
                        </button>
                      ))}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-3.5">
                      <div>
                        <label className="mb-1.5 block text-[13px] font-semibold text-ink">Username</label>
                        <div className="group relative">
                          <User className="pointer-events-none absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-ink-3 transition group-focus-within:text-brand" />
                          <input
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="worker123"
                            autoComplete="username"
                            className="h-11 w-full rounded-xl border border-line-strong bg-surface px-10 text-sm text-ink outline-none ring-brand/20 transition placeholder:text-ink-3 focus:border-brand focus:ring-4"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[13px] font-semibold text-ink">Password</label>
                        <div className="group relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[17px] -translate-y-1/2 text-ink-3 transition group-focus-within:text-brand" />
                          <input
                            type={showPass ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete={mode === "login" ? "current-password" : "new-password"}
                            className="h-11 w-full rounded-xl border border-line-strong bg-surface px-10 pr-11 text-sm text-ink outline-none ring-brand/20 transition placeholder:text-ink-3 focus:border-brand focus:ring-4"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            aria-label="Toggle password"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-3 transition hover:text-brand"
                          >
                            {showPass ? <EyeOff className="size-[17px]" /> : <Eye className="size-[17px]" />}
                          </button>
                        </div>
                      </div>

                      {mode === "login" && (
                        <div className="flex items-center justify-between pt-0.5">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-2">
                            <input type="checkbox" defaultChecked className="size-3.5 accent-brand" />
                            Remember me
                          </label>
                          <button type="button" className="text-xs font-semibold text-brand hover:underline">
                            Forgot password?
                          </button>
                        </div>
                      )}

                      {error && (
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-[13px] font-medium text-danger"
                        >
                          {error}
                        </motion.div>
                      )}

                      <motion.button
                        type="submit"
                        disabled={busy}
                        whileTap={{ scale: 0.985 }}
                        className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient text-sm font-bold text-white shadow-glow ring-focus transition hover:brightness-110 disabled:pointer-events-none disabled:opacity-60"
                      >
                        {busy ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <>
                            {mode === "login" ? "Sign in securely" : "Create account"}
                            <ArrowRight className="size-4" />
                          </>
                        )}
                      </motion.button>
                    </form>

                    <p className="mt-5 text-center text-[11px] leading-relaxed text-ink-3">
                      By continuing you agree to our{" "}
                      <a href="#" className="font-semibold text-brand hover:underline">Terms</a> and{" "}
                      <a href="#" className="font-semibold text-brand hover:underline">Privacy Policy</a>.
                    </p>

                    <div className="mt-5 flex items-center justify-center gap-2">
                      <Badge tone="success" dot>24/7 online</Badge>
                      <Badge tone="brand">Instant payouts</Badge>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ) : (
              /* ══════ STEP 2 — KB LOGIN CAPTCHA ══════ */
              <FadeIn>
                <div className="mb-4 flex items-center justify-between rounded-2xl border border-line/80 bg-surface/90 px-4 py-3 shadow-soft backdrop-blur">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand to-violet-500 text-[13px] font-extrabold text-white shadow-glow">
                      {username.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-[13px] font-bold leading-tight text-ink">{username}</p>
                      <p className="flex items-center gap-1 text-[11px] font-medium text-success">
                        <span className="size-1.5 rounded-full bg-success animate-live" /> Human verification
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setStep("credentials");
                      setRound(null);
                      setError("");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
                  >
                    <ArrowLeft className="size-3.5" /> Logout
                  </button>
                </div>

                {loading || !round ? (
                  <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line/80 bg-surface/95 shadow-card backdrop-blur-xl">
                    <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
                    <div className="flex flex-col items-center justify-center gap-3 py-20">
                      <div className="relative grid size-12 place-items-center">
                        <span className="absolute inset-0 rounded-full bg-brand/10 animate-ping" />
                        <Loader2 className="size-6 animate-spin text-brand" />
                      </div>
                      <span className="text-sm font-medium text-ink-2">Loading captcha…</span>
                    </div>
                  </div>
                ) : (
                  <KblCaptcha
                    round={round}
                    stage={captchaStage === "grid1" ? 1 : 2}
                    selected={selected}
                    locked={locked}
                    result={result}
                    onToggle={toggleCell}
                    onVerify={verifyGrid}
                  />
                )}

                {result === "correct" && (
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 text-center text-[13px] font-semibold text-success"
                  >
                    Captcha passed — entering your workspace…
                  </motion.p>
                )}
                {result === "incorrect" && (
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 text-center text-[13px] font-semibold text-danger"
                  >
                    Incorrect — restarting verification…
                  </motion.p>
                )}
              </FadeIn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ═══ EXACT kolotibablo KB Login captcha DOM (1:1 with real markup) ═══
 *
 *   .tab-pane.tab-captcha
 *     "Solve captcha" (fontbold)
 *     .mauto0.dtable
 *       .captcha-widget
 *         .captcha-info   → "Select all images containing <strong>dolphin</strong>"
 *         .grid-wrap (300×300)
 *           img.gr-image  → single base64 data:image (300×300)
 *           9× .cell      → absolute divs (100×100 each; left/top style) — overlays
 *         .bullets        → <span class="bullet">•</span> <span class="bullet">•</span>
 *         button.btn.btn-primary → <span class="label">Next / Verify</span>
 *
 * The internal DOM structure is replicated 1:1 for the CaptchaMaster extension.
 * Only the surrounding shell is the premium Captask surface — this grid is untouched.
 */
function KblCaptcha({
  round,
  stage,
  selected,
  locked,
  result,
  onToggle,
  onVerify,
}: {
  round: KblRound;
  stage: 1 | 2;
  selected: Set<number>;
  locked: boolean;
  result: "correct" | "incorrect" | null;
  onToggle: (n: number) => void;
  onVerify: () => void;
}) {
  const CELL_PX = 100; // each .cell is 100×100 on the 300×300 grid
  const position = (i: number) => ({
    left: ((i - 1) % 3) * CELL_PX,
    top: Math.floor((i - 1) / 3) * CELL_PX,
  });

  const ring =
    result === "correct"
      ? "ring-2 ring-emerald-400/70"
      : result === "incorrect"
        ? "ring-2 ring-rose-400/70"
        : "ring-1 ring-line";

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-line/80 bg-surface/95 shadow-card backdrop-blur-xl">
      <div className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />

      {/* header */}
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
            <ShieldCheck className="size-4" />
          </span>
          <div>
            <p className="text-[13px] font-bold leading-tight text-ink">Verify you&apos;re human</p>
            <p className="text-[11px] text-ink-3">Step {stage} of 2 · tile challenge</p>
          </div>
        </div>
        <Badge tone="brand" dot>Secure</Badge>
      </div>

      {/* step progress */}
      <div className="flex gap-1.5 px-5 pt-4">
        <span className={`h-1 flex-1 rounded-full transition-all duration-500 ${stage >= 1 ? "bg-brand-gradient" : "bg-line"}`} />
        <span className={`h-1 flex-1 rounded-full transition-all duration-500 ${stage >= 2 ? "bg-brand-gradient" : "bg-line"}`} />
      </div>

      <div className="flex justify-center px-5 pb-5 pt-4">
        {/* ═══ EXACT CAPTCHA DOM — DO NOT MODIFY SELECTORS ═══ */}
        <div className="tab-pane tab-captcha w-full max-w-[320px]">
          <div className="tac fontbold marginbottom10 text-center text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink-3">
            Solve captcha
          </div>

          {/* .mauto0.dtable — centered wrapper */}
          <div className="mauto0 dtable mx-auto">
            {/* .captcha-widget */}
            <div className={`captcha-widget overflow-hidden rounded-xl transition ${ring}`}>
              {/* .captcha-info — question with target */}
              <div className="captcha-info bg-soft px-3 py-2.5 text-center text-[13px] leading-snug text-ink">
                Select all images containing{" "}
                <strong className="font-bold text-brand">{round.targetLabel}</strong>
              </div>

              {/* .grid-wrap — fixed 300×300, gr-image + absolute .cell overlays */}
              <div
                className="grid-wrap relative bg-white"
                style={{ width: 300, height: 300 }}
              >
                {/* .gr-image — ONE composed base64 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="gr-image block"
                  src={round.gridDataUrl}
                  width={300}
                  height={300}
                  alt="captcha"
                  draggable={false}
                />

                {/* 9 × .cell — absolute-positioned click targets */}
                {round.cells.map((c) => {
                  const sel = selected.has(c.index);
                  const pos = position(c.index);
                  return (
                    <motion.div
                      key={c.index}
                      onClick={() => onToggle(c.index)}
                      whileTap={{ scale: 0.97 }}
                      className={`cell absolute cursor-pointer transition duration-150 ${
                        sel
                          ? "bg-emerald-400/25 ring-2 ring-inset ring-emerald-400"
                          : "hover:bg-sky-400/20"
                      }`}
                      style={{ ...pos, width: CELL_PX, height: CELL_PX }}
                    >
                      {sel && (
                        <span className="grid h-full w-full place-items-center">
                          <motion.span
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: "spring", stiffness: 500, damping: 26 }}
                            className="grid size-8 place-items-center rounded-full bg-emerald-500 text-white shadow-lg ring-2 ring-white/70"
                          >
                            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3.5}>
                              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </motion.span>
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* .bullets — pagination dots */}
              <div className="bullets flex justify-center gap-1.5 border-t border-line bg-surface py-3 text-[18px] leading-none">
                <span className={`bullet font-bold transition ${stage === 1 ? "text-brand" : "text-line-strong"}`}>•</span>
                <span className={`bullet font-bold transition ${stage === 2 ? "text-brand" : "text-line-strong"}`}>•</span>
              </div>

              {/* .btn.btn-primary with .label — compact "Next" / "Verify" */}
              <div className="flex justify-center px-3 pb-4 pt-3">
                <motion.button
                  onClick={onVerify}
                  disabled={locked}
                  whileTap={{ scale: 0.97 }}
                  className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                  style={{
                    backgroundColor: "#2563eb",
                    borderColor: "#1d4ed8",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 13,
                    padding: "8px 34px",
                    borderRadius: 10,
                    boxShadow: "0 8px 20px -8px rgba(37,99,235,0.65)",
                  }}
                >
              <span className="label inline-flex items-center gap-1.5">
                {result === "correct" ? <Check className="size-4" /> : stage === 1 ? "Next" : "Verify"}
              </span>
                </motion.button>
              </div>
            </div>
          </div>
        </div>
        {/* ═══ END EXACT CAPTCHA DOM ═══ */}
      </div>
    </div>
  );
}
