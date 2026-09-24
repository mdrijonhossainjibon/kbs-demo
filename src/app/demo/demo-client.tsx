"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CircleSlash,
  Menu,
  Puzzle,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { KbsDemoPanel, type KbsDemoOutcome } from "@/components/captcha/kbs-demo-panel";
import {
  ArkosePanel,
  AwsWafPanel,
  GeetestPanel,
  GeetestV3Panel,
  HcaptchaPanel,
  RecaptchaEnterprisePanel,
  RecaptchaPanel,
  TextCaptchaPanel,
  TurnstilePanel,
} from "@/components/captcha/panels";
import { CONFIGURED_DEMO_COUNT, DEMO_ENTRIES, type DemoId } from "@/lib/demo-data";
import { cn } from "@/lib/cn";

type Outcome = { ok: boolean; at: string; note: string };

const NOW = () => new Date().toTimeString().split(" ")[0];

function isDemoId(value: string | null): value is DemoId {
  return value !== null && DEMO_ENTRIES.some((e) => e.id === value);
}

export function DemoClient() {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // `/demo?demo=aws` deep-links straight to a provider.
  const initial = search.get("demo");
  const [active, setActive] = useState<DemoId>(() => (isDemoId(initial) ? initial : "recaptcha"));
  const [menuOpen, setMenuOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // Remount counter so a demo can be replayed from scratch.
  const [runKey, setRunKey] = useState(0);

  // Keep the URL in sync so a provider can be linked/bookmarked/reloaded.
  useEffect(() => {
    if (!isDemoId(search.get("demo"))) return;
    setActive(search.get("demo") as DemoId);
    setOutcome(null);
    setRunKey((n) => n + 1);
  }, [search]);

  const entry = useMemo(() => DEMO_ENTRIES.find((e) => e.id === active) ?? DEMO_ENTRIES[0], [active]);

  const replay = useCallback(() => {
    setOutcome(null);
    setRunKey((n) => n + 1);
  }, []);

  const select = useCallback(
    (id: DemoId) => {
      setActive(id);
      setMenuOpen(false);
      setOutcome(null);
      setRunKey((n) => n + 1);
      router.replace(`${pathname}?demo=${id}`, { scroll: false });
    },
    [pathname, router],
  );

  const record = useCallback((ok: boolean, note: string) => {
    setOutcome({ ok, at: NOW(), note });
  }, []);

  const menu = (
    <>
      <div className="px-3 pb-3">
        <p className="text-[10px] font-bold uppercase tracking-widest text-ink-3">Demo providers</p>
        <p className="mt-0.5 text-[11px] text-ink-3">
          {CONFIGURED_DEMO_COUNT}/{DEMO_ENTRIES.length} live
        </p>
      </div>
      <nav className="space-y-1">
        {DEMO_ENTRIES.map((item) => {
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => select(item.id)}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors duration-200",
                isActive ? "text-brand" : "text-ink-2 hover:bg-soft hover:text-ink",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="demo-active-pill"
                  className="absolute inset-0 rounded-xl bg-brand/10 ring-1 ring-inset ring-brand/20"
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                />
              )}
              <item.icon
                className={cn(
                  "relative z-10 size-[18px] shrink-0 transition-colors",
                  isActive ? "text-brand" : "text-ink-3 group-hover:text-ink-2",
                )}
              />
              <span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>
              <span className="relative z-10 shrink-0">
                {item.configured ? (
                  item.demoKey ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">
                      <span className="size-1.5 rounded-full bg-brand animate-live" /> Demo key
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
                      <span className="size-1.5 rounded-full bg-success animate-live" /> Live
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning">
                    <CircleSlash className="size-3" /> No key
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-6 border-t border-line pt-4">
        <Link
          href="/geetest"
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
        >
          <Puzzle className="size-[18px] text-ink-3" />
          GeeTest playground
        </Link>
        <Link
          href="/work"
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
        >
          <ShieldCheck className="size-[18px] text-ink-3" />
          Work bench
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
        >
          <ArrowLeft className="size-[18px] text-ink-3" />
          Back to home
        </Link>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* ── desktop sidebar ── */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 px-2">
          <Wordmark />
        </Link>
        {menu}
      </aside>

      {/* ── main column ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-bar sticky top-0 z-40 pt-safe">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open provider menu"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-2 hover:text-ink"
              >
                <Menu className="size-5" />
              </button>
              <span className="truncate text-base font-extrabold tracking-tight">
                Capa<span className="text-brand">task</span>{" "}
                <span className="text-xs font-bold text-ink-3">Demo</span>
              </span>
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-bold text-ink">Captcha Demo</p>
              <p className="text-xs text-ink-3">Every integration, live in the browser.</p>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main className="app-scroll mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:pb-10">
          {/* page intro */}
          <div className="mb-5">
            <h1 className="text-lg font-extrabold tracking-tight text-ink sm:text-xl">
              Select one of the menu options to the left.
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              Pick a provider to mount its real widget. Results are reported below each challenge.
            </p>
          </div>

          {/* active panel */}
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-soft sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <entry.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-extrabold tracking-tight text-ink">{entry.label}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-3">{entry.blurb}</p>
                </div>
              </div>
              <div className="shrink-0">
                {!entry.configured ? (
                  <Badge tone="warning">Needs key</Badge>
                ) : entry.demoKey ? (
                  <Badge tone="brand" dot>
                    Demo key
                  </Badge>
                ) : (
                  <Badge tone="success" dot>
                    Live
                  </Badge>
                )}
              </div>
            </div>

            {/* panel body */}
            <div className="flex justify-center">
              <div className="w-full max-w-[560px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${active}-${runKey}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  >
                    <DemoPanel id={active} onResult={record} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* result + replay */}
            <div className="mt-4 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <OutcomeBanner outcome={outcome} />
                <Button variant="outline" size="sm" onClick={replay}>
                  <ShieldCheck className="size-4" /> Reset challenge
                </Button>
              </div>
            </div>
          </section>

          {/* missing keys hint */}
          {!entry.configured && entry.configuredEnvVars.length > 0 && (
            <div className="mt-4 rounded-2xl border border-warning/30 bg-warning/5 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-warning">Missing environment keys</p>
              <ul className="mt-1.5 space-y-1">
                {entry.configuredEnvVars.map((k) => (
                  <li key={k}>
                    <code className="block break-all font-mono text-[11px] font-semibold text-ink-2">{k}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </main>
      </div>

      {/* ── mobile drawer ── */}
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} side="left" className="h-full py-4">
        <div className="px-4 pb-2 pt-1">
          <Wordmark />
        </div>
        <nav className="flex-1 overflow-y-auto px-4">{menu}</nav>
      </Sheet>
    </div>
  );
}

function DemoPanel({
  id,
  onResult,
}: {
  id: DemoId;
  onResult: (ok: boolean, note: string) => void;
}) {
  if (id === "recaptcha") {
    return <RecaptchaPanel onDone={(ok) => onResult(ok, ok ? "reCAPTCHA verified." : "reCAPTCHA failed.")} />;
  }
  if (id === "recaptcha-qr") {
    return (
      <RecaptchaEnterprisePanel
        onDone={(ok) => onResult(ok, ok ? "reCAPTCHA Enterprise verified." : "reCAPTCHA Enterprise failed.")}
      />
    );
  }
  if (id === "hcaptcha") {
    return <HcaptchaPanel onDone={(ok) => onResult(ok, ok ? "hCaptcha verified." : "hCaptcha failed.")} />;
  }
  if (id === "turnstile") {
    return <TurnstilePanel onPass={() => onResult(true, "Turnstile token received.")} />;
  }
  if (id === "aws") {
    return (
      <AwsWafPanel onDone={(ok) => onResult(ok, ok ? "AWS WAF token received." : "AWS WAF CAPTCHA failed.")} />
    );
  }
  if (id === "geetest") {
    return <GeetestPanel onDone={(ok) => onResult(ok, ok ? "GeeTest validated." : "GeeTest failed.")} />;
  }
  if (id === "geetest-v3") {
    return <GeetestV3Panel onDone={(ok) => onResult(ok, ok ? "GeeTest v3 validated." : "GeeTest v3 failed.")} />;
  }
  if (id === "funcaptcha") {
    return (
      <ArkosePanel onDone={(ok) => onResult(ok, ok ? "Arkose token received." : "Arkose challenge failed.")} />
    );
  }
  if (id === "text") {
    return (
      <TextCaptchaPanel onDone={(ok) => onResult(ok, ok ? "Text CAPTCHA verified." : "Text CAPTCHA failed.")} />
    );
  }
  if (id === "kbs") {
    return (
      <KbsDemoPanel
        onResult={(o: KbsDemoOutcome) =>
          onResult(
            o.ok,
            o.ok
              ? `Correct — ${o.expected.length} matching tile${o.expected.length > 1 ? "s" : ""}.`
              : `Incorrect — expected tiles [${o.expected.join(", ")}].`,
          )
        }
        onSkip={() => onResult(false, "Challenge skipped.")}
      />
    );
  }
  return null;
}

function OutcomeBanner({ outcome }: { outcome: Outcome | null }) {
  if (!outcome) {
    return <p className="text-[11px] font-semibold text-ink-3">No result yet — solve the challenge above.</p>;
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold",
        outcome.ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
      )}
    >
      {outcome.ok ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
      <span className="font-mono text-[10px] opacity-70">{outcome.at}</span>
      {outcome.note}
      {outcome.ok && <Check className="size-3.5" />}
    </span>
  );
}
