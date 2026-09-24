"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import {
  ARKOSE_PUBLIC_KEY,
  clearArkose,
  waitForArkose,
  type ArkoseEnforcementApi,
  type ArkoseSetupConfig,
} from "@/lib/arkose";
import {
  AWS_WAF_CAPTCHA_API_KEY,
  AWS_WAF_CAPTCHA_CONFIGURED,
  clearAwsWafCaptcha,
  waitForAwsWafCaptcha,
} from "@/lib/awswaf";
import {
  GEETEST_CONFIGURED,
  GEETEST_EFFECTIVE_CAPTCHA_ID,
  waitForGeetest,
  type GeetestCaptchaInstance,
  type GeetestProduct,
} from "@/lib/geetest";
import {
  GEETEST_V3_USING_DEMO_GT,
  waitForGeetestV3,
  type GeetestV3Challenge,
  type GeetestV3Instance,
  type GeetestV3Product,
} from "@/lib/geetest-v3";
import {
  HCAPTCHA_CONFIGURED,
  HCAPTCHA_EFFECTIVE_SITEKEY,
  HCAPTCHA_USING_DEMO_KEY,
  waitForHcaptcha,
} from "@/lib/hcaptcha";
import { RECAPTCHA_CONFIGURED, RECAPTCHA_SITEKEY, waitForRecaptcha } from "@/lib/recaptcha";
import {
  RECAPTCHA_ENTERPRISE_CONFIGURED,
  RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY,
  RECAPTCHA_ENTERPRISE_USING_FALLBACK,
  RECAPTCHA_UNIVERSAL_KEY,
  clearRecaptchaEnterprise,
  waitForRecaptchaEnterprise,
  watchForQrChallenge,
} from "@/lib/recaptcha-enterprise";
import { TURNSTILE_CONFIGURED, TURNSTILE_SITEKEY, waitForTurnstile } from "@/lib/turnstile";
import { WidgetNotConfigured } from "@/components/captcha/widget-not-configured";

type WidgetStatus = "loading" | "ready" | "verified" | "error";

/**
 * Shared captcha widget panels.
 *
 * Every panel embeds the vendor's REAL widget (explicit rendering) and reports
 * its outcome through a single callback. The panels are intentionally
 * self-contained so both the work bench (`/work`) and the demo gallery
 * (`/demo`) can mount them without sharing scheduler state.
 */

/* ═══════════ Google reCAPTCHA v2 — REAL widget (google.com/recaptcha) ═══════════ */
export function RecaptchaPanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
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
      cancelled = true;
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

function RecaptchaBadge() {
  return (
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

/* ═══════════ hCaptcha — REAL widget (js.hcaptcha.com) ═══════════ */
export function HcaptchaPanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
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
          sitekey: HCAPTCHA_EFFECTIVE_SITEKEY,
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
          {HCAPTCHA_USING_DEMO_KEY && (
            <span className="hcaptcha-demo-badge" title="No NEXT_PUBLIC_HCAPTCHA_SITEKEY set">
              DEMO
            </span>
          )}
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

/* ═══════════ Cloudflare Turnstile — REAL widget ═══════════ */
export function TurnstilePanel({ onPass }: { onPass: () => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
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

/* ═══════════ AWS WAF CAPTCHA — REAL widget (AwsWafCaptcha) ═══════════
 * SDK exposes only `renderCaptcha` (no reset/hide), so each new challenge gets
 * a fresh panel instance via a React key and the container is emptied on unmount.
 */
export function AwsWafPanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
  const [message, setMessage] = useState("Loading AWS WAF CAPTCHA…");

  useEffect(() => {
    if (!AWS_WAF_CAPTCHA_CONFIGURED) return;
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
        const waf = await waitForAwsWafCaptcha();
        if (cancelled || !containerRef.current || !waf) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load AWS WAF CAPTCHA. Check your connection and retry.");
          }
          return;
        }

        waf.renderCaptcha(containerRef.current, {
          apiKey: AWS_WAF_CAPTCHA_API_KEY,
          dynamicWidth: true,
          onLoad: () => {
            setStatus("ready");
            setMessage("Complete the CAPTCHA to continue.");
          },
          onSuccessVoucher: () => {
            setMessage("Voucher received — fetching WAF token…");
          },
          onSuccess: () => {
            setStatus("verified");
            setMessage("Success! Token received.");
            later(() => settle(true), 600);
          },
          onError: (error) => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage(error?.message ? `CAPTCHA error — ${error.message}` : "CAPTCHA error — please retry.");
            later(() => settle(false), 1200);
          },
          onFailure: () => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage("CAPTCHA service unreachable — check your network.");
            later(() => settle(false), 1200);
          },
        });
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load AWS WAF CAPTCHA. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      clearAwsWafCaptcha(containerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!AWS_WAF_CAPTCHA_CONFIGURED) {
    return (
      <WidgetNotConfigured
        provider="AWS WAF CAPTCHA"
        envVar="NEXT_PUBLIC_AWS_WAF_CAPTCHA_URL"
        secondEnvVar="NEXT_PUBLIC_AWS_WAF_CAPTCHA_API_KEY"
      />
    );
  }

  return (
    <div className="awswaf-card">
      <div className="awswaf-head">
        <span className="awswaf-badge">AWS</span>
        <span className="awswaf-brand">WAF CAPTCHA</span>
      </div>

      <div className="awswaf-mount">
        <div ref={containerRef} className="awswaf-slot" />
      </div>

      <p
        className={`awswaf-status${
          status === "error" ? " awswaf-status-error" : status === "verified" ? " awswaf-status-ok" : ""
        }`}
      >
        {message}
      </p>
    </div>
  );
}

/* ═══════════ GeeTest v4 — REAL widget (static.geetest.com/v4/gt4.js) ═══════════
 * `initGeetest4({ captchaId, product }, cb)` hands back a captcha object; for the
 * `float`/`popup` products we `appendTo` our container, while `bind` renders a
 * button and reveals the challenge via `showCaptcha()`. `getValidate()` is read
 * inside `onSuccess`, and `reset()` lets a failed attempt retry in place.
 */
export function GeetestPanel({
  onDone,
  product = "float",
  riskType = "slide",
  label,
}: {
  onDone: (ok: boolean) => void;
  product?: GeetestProduct;
  /** v4 challenge form (`slide`, `nine`, `winlinze`, `match`, `icon`, `ai`…). */
  riskType?: string;
  /** Optional header label (e.g. "Image", "Gobang"). */
  label?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const captchaRef = useRef<GeetestCaptchaInstance | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
  const [message, setMessage] = useState("Loading GeeTest…");

  useEffect(() => {
    if (!GEETEST_CONFIGURED) return;
    let cancelled = false;
    const settle = (ok: boolean) => {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      onDone(ok);
    };
    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(setTimeout(fn, ms));
    };
    const readyHint =
      product === "bind" ? "Click the button to open the challenge." : challengeHint(riskType);

    (async () => {
      try {
        const init = await waitForGeetest();
        if (cancelled || !containerRef.current || !init) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load GeeTest. Check your connection and retry.");
          }
          return;
        }

        init(
          {
            captchaId: GEETEST_EFFECTIVE_CAPTCHA_ID,
            product,
            language: "eng",
            riskType,
            randomKey: true,
          },
          (captcha) => {
            if (cancelled || !containerRef.current) return;
            captchaRef.current = captcha;

            captcha.onSuccess(() => {
              setStatus("verified");
              setMessage("Success! Verifying…");
              later(() => settle(true), 600);
            });
            captcha.onError(() => {
              if (settledRef.current) return;
              setStatus("error");
              setMessage("GeeTest error — please retry.");
              later(() => {
                if (cancelled) return;
                try {
                  captcha.reset();
                } catch {
                  /* ignore */
                }
                setStatus("ready");
                setMessage(readyHint);
              }, 1200);
            });
            captcha.onClose(() => {
              if (settledRef.current) return;
              setStatus("ready");
              setMessage(
                product === "bind"
                  ? "Challenge closed — click again to continue."
                  : "Challenge closed — try again to continue.",
              );
            });

            if (product === "bind") {
              captcha.onReady(() => {
                setStatus("ready");
                setMessage(readyHint);
              });
            } else {
              captcha.appendTo(containerRef.current);
              setStatus("ready");
              setMessage(readyHint);
            }
          },
        );
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load GeeTest. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      try {
        captchaRef.current?.destroy();
      } catch {
        /* ignore */
      }
      captchaRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, riskType]);

  if (!GEETEST_CONFIGURED) {
    return <WidgetNotConfigured provider="GeeTest" envVar="NEXT_PUBLIC_GEETEST_CAPTCHA_ID" />;
  }

  return (
    <div className="geetest-card">
      <div className="geetest-head">
        <span className="geetest-badge">GEETEST</span>
        <span className="geetest-brand">GeeTest v4 · {label ?? PRODUCT_LABEL[product] ?? product}</span>
      </div>

      <div className="geetest-mount">
        <div ref={containerRef} className="geetest-slot" />
        {product === "bind" && (
          <button
            type="button"
            onClick={() => {
              try {
                captchaRef.current?.showCaptcha();
              } catch {
                /* ignore */
              }
            }}
            disabled={status === "loading"}
            className="geetest-bindbtn"
          >
            Open challenge
          </button>
        )}
      </div>

      <p
        className={`geetest-status${
          status === "error" ? " geetest-status-error" : status === "verified" ? " geetest-status-ok" : ""
        }`}
      >
        {message}
      </p>
    </div>
  );
}

/** Display label for each GeeTest product/animation style. */
const PRODUCT_LABEL: Record<string, string> = {
  float: "Float",
  popup: "Popup",
  bind: "Bind",
  custom: "Custom",
};

/** Human hint matching the v4 challenge form selected via `riskType`. */
function challengeHint(riskType: string): string {
  switch (riskType) {
    case "nine":
      return "Select the matching images in order.";
    case "winlinze":
      return "Play Gobang — line up five in a row to pass.";
    case "match":
      return "Clear the icons by matching pairs.";
    case "icon":
      return "Tap the requested icons in the correct order.";
    case "ai":
      return "Complete the challenge to continue.";
    default:
      return "Slide to fit the puzzle piece.";
  }
}

/** Display label for each v3 challenge form. */
const CHALLENGE_LABEL: Record<string, string> = {
  slide: "Slide",
  click: "Click",
  voice: "Voice",
  icon: "Icon",
  fullpage: "Fullpage",
};

/** Human hint matching the v3 challenge form. */
function v3ChallengeHint(challengeType: string): string {
  switch (challengeType) {
    case "click":
      return "Tap the requested characters in order.";
    case "voice":
      return "Press play, then type the characters you hear.";
    case "icon":
      return "Tap the requested icons in the correct order.";
    case "fullpage":
      return "Press the button to verify — a puzzle only appears for risky sessions.";
    default:
      return "Slide to fit the puzzle piece.";
  }
}

/* ═══════════ GeeTest v3 — REAL legacy widget (static.geetest.com/static/tools/gt.js) ═══════════
 * v3 is a separate protocol from v4: `initGeetest({ gt, challenge }, cb)` needs a
 * server-registered challenge, which we fetch from `/api/geetest/register`. The
 * instance exposes `onReady/onSuccess/onError/onClose/onRefresh` and `getValidate()`.
 * Unlike v4 there is no `captchaId`; the `gt` identifies the account, and the
 * `challenge` is single-use — every failed attempt refetches via `reset()` + a
 * fresh challenge, so the panel re-registers then re-inits the widget.
 */
export function GeetestV3Panel({
  onDone,
  product = "float",
  challengeType = "slide",
}: {
  onDone: (ok: boolean) => void;
  product?: GeetestV3Product;
  /** v3 challenge form: the register route mints the matching gt/challenge. */
  challengeType?: GeetestV3Challenge;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const captchaRef = useRef<GeetestV3Instance | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
  const [message, setMessage] = useState("Loading GeeTest v3…");
  // Bumped to force a full re-init (fresh challenge + widget) after a miss.
  const [attempt, setAttempt] = useState(0);
  // `product: "custom"` centers the pop-out challenge inside a caller-provided
  // area, so it needs a stable id that exists before `initGeetest` runs.
  const areaId = `geetest-v3-area-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    let cancelled = false;
    const settle = (ok: boolean) => {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      onDone(ok);
    };
    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    const clearContainer = () => {
      try {
        captchaRef.current?.destroy();
      } catch {
        /* ignore */
      }
      captchaRef.current = null;
      if (containerRef.current) containerRef.current.innerHTML = "";
    };

    /** Refetch a challenge and re-init the widget in place. */
    const restart = () => {
      if (cancelled || settledRef.current) return;
      clearContainer();
      setStatus("loading");
      setMessage("Loading GeeTest v3…");
      later(() => setAttempt((n) => n + 1), 150);
    };

    const readyHint =
      product === "bind" ? "Click the button to open the challenge." : v3ChallengeHint(challengeType);

    (async () => {
      try {
        const [init, res] = await Promise.all([
          waitForGeetestV3(),
          fetch(`/api/geetest/register?type=${challengeType}`, { cache: "no-store" }),
        ]);
        if (cancelled || !containerRef.current) return;
        if (!init || !res.ok) {
          setStatus("error");
          setMessage("Could not load GeeTest v3. Check your connection and retry.");
          return;
        }

        const data = (await res.json()) as { gt?: string; challenge?: string; new_captcha?: boolean };
        if (!data.gt || !data.challenge) {
          setStatus("error");
          setMessage("Could not register the GeeTest v3 challenge. Please retry.");
          return;
        }

        init(
          {
            gt: data.gt,
            challenge: data.challenge,
            offline: false,
            new_captcha: data.new_captcha ?? true,
            product,
            lang: "en",
            https: true,
            ...(product === "custom" ? { area: `#${areaId}` } : {}),
          },
          (captcha) => {
            if (cancelled || !containerRef.current) return;
            captchaRef.current = captcha;

            captcha.onReady(() => {
              setStatus("ready");
              setMessage(readyHint);
            });
            captcha.onSuccess(() => {
              setStatus("verified");
              setMessage("Success! Verifying…");
              later(() => settle(true), 600);
            });
            captcha.onError(() => {
              if (settledRef.current) return;
              setStatus("error");
              setMessage("GeeTest v3 error — loading a fresh challenge…");
              later(restart, 1200);
            });
            captcha.onClose(() => {
              if (settledRef.current) return;
              setStatus("ready");
              setMessage(
                product === "bind" ? "Challenge closed — click again to continue." : "Challenge closed — slide again to continue.",
              );
            });

            if (product === "bind") {
              // `bind` has no visible vendor button: `appendTo` is invalid and the
              // challenge is opened by our own button calling `verify()`.
              setStatus("ready");
              setMessage(readyHint);
            } else {
              captcha.appendTo(containerRef.current);
              setStatus("ready");
              setMessage(readyHint);
            }
          },
        );
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load GeeTest v3. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      clearContainer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, product, challengeType]);

  return (
    <div className="geetest-card">
      <div className="geetest-head">
        <span className="geetest-badge">GEETEST</span>
        <span className="geetest-brand">
          GeeTest v3 · {CHALLENGE_LABEL[challengeType] ?? challengeType}
        </span>
        {GEETEST_V3_USING_DEMO_GT && (
          <span className="geetest-demo-badge" title="No NEXT_PUBLIC_GEETEST_V3_GT set">
            DEMO
          </span>
        )}
      </div>

      <div className="geetest-mount">
        <div ref={containerRef} className="geetest-slot" />
        {product === "custom" && <div id={areaId} className="geetest-area" />}
        {product === "bind" && (
          <button
            type="button"
            onClick={() => {
              try {
                captchaRef.current?.verify();
              } catch {
                /* ignore */
              }
            }}
            disabled={status === "loading"}
            className="geetest-bindbtn"
          >
            Open challenge
          </button>
        )}
      </div>

      <p
        className={`geetest-status${
          status === "error" ? " geetest-status-error" : status === "verified" ? " geetest-status-ok" : ""
        }`}
      >
        {message}
      </p>
    </div>
  );
}

/* ═══════════ Arkose Labs FunCAPTCHA — REAL widget (client-api.arkoselabs.com) ═══════════
 * Arkose publishes its API through a script `data-callback`, not a stable
 * global, so `loadArkose(key)` wires that handshake and resolves with the API
 * object. The public key is also part of the script PATH (`/v2/<key>/api.js`).
 *
 * Public keys are DOMAIN-LOCKED. A key registered for another site cannot issue
 * a token from here, so this panel mirrors Arkose's own demo page: it accepts a
 * key at runtime, letting you paste a key registered for whatever host you are
 * actually testing from.
 */
export function ArkosePanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<ArkoseEnforcementApi | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
  const [message, setMessage] = useState("Loading Arkose FunCAPTCHA…");
  // The key actually in use: the configured one, or one pasted at runtime.
  const [activeKey, setActiveKey] = useState(ARKOSE_PUBLIC_KEY);
  const [draftKey, setDraftKey] = useState("");

  useEffect(() => {
    let cancelled = false;
    const settle = (ok: boolean) => {
      if (cancelled || settledRef.current) return;
      settledRef.current = true;
      onDone(ok);
    };
    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    settledRef.current = false;
    setStatus("loading");
    setMessage("Loading Arkose FunCAPTCHA…");

    (async () => {
      try {
        const api = await waitForArkose(12000, activeKey);
        if (cancelled || !containerRef.current || !api) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load Arkose FunCAPTCHA. Check your connection and retry.");
          }
          return;
        }
        apiRef.current = api;

        // Keyed mode sends the key in both the script path and `setConfig`;
        // keyless mode mirrors demo.arkoselabs.com (no key at all).
        const config: ArkoseSetupConfig = {
          ...(activeKey ? { publicKey: activeKey } : {}),
          selector: `#${ARKOSE_CONTAINER_ID}`,
          mode: "inline",
          language: "en",
          onReady: () => {
            setStatus("ready");
            setMessage("Complete the challenge to continue.");
          },
          onShow: () => {
            setStatus("ready");
            setMessage("Complete the challenge to continue.");
          },
          onCompleted: (response) => {
            if (cancelled) return;
            const token = response?.token ?? "";
            setStatus("verified");
            setMessage(`Success! Token received (${String(token).length} chars).`);
            later(() => settle(true), 600);
          },
          // Arkose suppresses the challenge when it decides the client cannot be
          // verified (bot detection, unregistered origin, keyless + no session).
          onSuppress: () => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage(
              activeKey
                ? "Arkose suppressed this session. The key may not be enabled for this domain — reload to retry."
                : "Arkose suppressed the challenge without a public key. Paste a key registered for this domain.",
            );
            later(() => settle(false), 1500);
          },
          onError: (response) => {
            if (settledRef.current) return;
            const detail =
              typeof response?.error === "string" ? response.error : response?.error?.error ?? undefined;
            setStatus("error");
            setMessage(detail ? `Arkose error — ${detail}` : "Arkose error — please retry.");
            later(() => settle(false), 1200);
          },
          onFailed: (response) => {
            if (settledRef.current) return;
            const detail =
              typeof response?.error === "string" ? response.error : response?.error?.error ?? undefined;
            setStatus("error");
            setMessage(
              detail
                ? `Arkose could not start — ${detail}`
                : "Arkose could not start — the public key is not enabled for this domain.",
            );
            later(() => settle(false), 1500);
          },
        };

        if (activeKey) {
          api.setup(config);
        } else {
          api.setConfig(config);
        }

        // Watchdog: when neither onReady nor onSuppress fires (the enforcement
        // frame loads but stays inert), report the outcome instead of hanging.
        timersRef.current.push(
          setTimeout(() => {
            if (cancelled || settledRef.current) return;
            const frame = containerRef.current?.querySelector<HTMLIFrameElement>("iframe");
            const inert = frame ? frame.clientWidth === 0 || frame.clientHeight === 0 : true;
            if (!frame || inert) {
              setStatus("error");
              setMessage(
                activeKey
                  ? "Arkose did not start for this domain — the key is only valid on the host it was registered for."
                  : "Arkose needs a public key on this origin. Paste the key registered for this domain below.",
              );
            } else {
              setStatus("ready");
              setMessage("Complete the challenge to continue.");
            }
          }, 8000),
        );
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load Arkose FunCAPTCHA. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      try {
        apiRef.current?.reset();
      } catch {
        /* ignore */
      }
      apiRef.current = null;
      clearArkose(containerRef.current);
    };
  }, [activeKey]);

  const configured = activeKey.length > 0;

  return (
    <div className="arkose-card">
      <div className="arkose-head">
        <span className="arkose-badge">ARKOSE</span>
        <span className="arkose-brand">FunCAPTCHA</span>
        {!configured && (
          <span className="arkose-demo-badge" title="No public key in use">
            KEYLESS
          </span>
        )}
      </div>

      <div className="arkose-mount">
        {/* `data-arkose-public-key` is the SDK's own DOM discovery attribute.
            Omitted when keyless, matching demo.arkoselabs.com. */}
        <div
          id={ARKOSE_CONTAINER_ID}
          ref={containerRef}
          className="arkose-slot"
          {...(activeKey ? { "data-arkose-public-key": activeKey } : {})}
        />
      </div>

      <p
        className={`arkose-status${
          status === "error" ? " arkose-status-error" : status === "verified" ? " arkose-status-ok" : ""
        }`}
      >
        {message}
      </p>

      {/* Runtime key entry — Arkose keys are domain-locked, so the key has to
          match whatever host the challenge is being solved from. */}
      <div className="arkose-keyrow">
        <input
          type="text"
          value={draftKey}
          onChange={(e) => setDraftKey(e.target.value.trim())}
          onKeyDown={(e) => {
            if (e.key === "Enter" && draftKey) setActiveKey(draftKey);
          }}
          placeholder="Paste a public key for this domain"
          aria-label="Arkose public key"
          autoComplete="off"
          spellCheck={false}
          className="arkose-keyinput"
        />
        <button
          type="button"
          onClick={() => setActiveKey(draftKey)}
          disabled={!draftKey || draftKey === activeKey}
          className="arkose-keybtn"
        >
          Use key
        </button>
        {configured && ARKOSE_PUBLIC_KEY !== activeKey && (
          <button
            type="button"
            onClick={() => {
              setDraftKey("");
              setActiveKey(ARKOSE_PUBLIC_KEY);
            }}
            className="arkose-keybtn arkose-keybtn-ghost"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

/** Stable id so Arkose `setup({ selector })` can target our container. */
const ARKOSE_CONTAINER_ID = "captask-arkose-container";

/* ═══════════ Text-based CAPTCHA — LOCAL (signed, server-issued) ═══════════
 * The server renders a distorted code as an SVG and signs the answer into a
 * token (see `src/lib/text-captcha.ts`). The answer is only ever checked
 * server-side, so the client cannot read or forge it.
 */
export function TextCaptchaPanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [token, setToken] = useState("");
  const [image, setImage] = useState("");
  const [answer, setAnswer] = useState("");
  const [length, setLength] = useState(6);
  const [status, setStatus] = useState<WidgetStatus>("loading");
  const [message, setMessage] = useState("Loading challenge…");
  const [busy, setBusy] = useState(false);

  const settle = (ok: boolean) => {
    if (settledRef.current) return;
    settledRef.current = true;
    onDone(ok);
  };

  const load = async () => {
    setStatus("loading");
    setMessage("Loading challenge…");
    setAnswer("");
    setBusy(false);
    try {
      const res = await fetch("/api/text-captcha", { cache: "no-store" });
      if (!res.ok) throw new Error("challenge");
      const data = (await res.json()) as { token: string; image: string; length: number };
      setToken(data.token);
      setImage(data.image);
      setLength(data.length);
      setStatus("ready");
      setMessage("Type the characters shown in the image.");
    } catch {
      setStatus("error");
      setMessage("Could not load the challenge. Please retry.");
    }
  };

  useEffect(() => {
    void load();
    return () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    if (busy || status === "loading" || !token) return;
    setBusy(true);
    try {
      const res = await fetch("/api/text-captcha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, answer }),
      });
      const data = (await res.json()) as { ok: boolean; reason?: string };
      if (data.ok) {
        setStatus("verified");
        setMessage("Success! Answer verified.");
        timersRef.current.push(setTimeout(() => settle(true), 600));
        return;
      }
      setStatus("error");
      setMessage(
        data.reason === "expired"
          ? "Challenge expired — a fresh one was issued."
          : "Incorrect code — try again.",
      );
      setBusy(false);
      // A miss always issues a fresh challenge so stale tokens cannot be reused.
      timersRef.current.push(setTimeout(() => void load(), 900));
    } catch {
      setStatus("error");
      setMessage("Verification failed — please retry.");
      setBusy(false);
    }
  }

  return (
    <div className="textcap-card">
      <div className="textcap-head">
        <span className="textcap-badge">TEXT</span>
        <span className="textcap-brand">Text CAPTCHA</span>
      </div>

      <div className="textcap-mount">
        {status === "loading" || !image ? (
          <div className="flex min-h-[96px] items-center justify-center gap-2 text-xs font-semibold text-slate-400">
            <Loader2 className="size-4 animate-spin" /> Loading challenge…
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="textcap-image" src={image} alt="Text CAPTCHA challenge" draggable={false} />
        )}
      </div>

      <div className="textcap-actions">
        <input
          type="text"
          value={answer}
          onChange={(e) => setAnswer(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") void submit();
          }}
          maxLength={length}
          placeholder={"•".repeat(length)}
          aria-label="Type the characters shown in the image"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="textcap-input"
          disabled={busy || status === "loading"}
        />
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy || status === "loading" || answer.length === 0}
          className="textcap-submit"
        >
          {busy ? "Checking…" : "Verify"}
        </button>
        <button
          type="button"
          onClick={() => void load()}
          disabled={busy}
          aria-label="Get a new challenge"
          className="textcap-refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      </div>

      <p
        className={`textcap-status${
          status === "error" ? " textcap-status-error" : status === "verified" ? " textcap-status-ok" : ""
        }`}
      >
        {message}
      </p>
    </div>
  );
}

/* ═══════════ Google reCAPTCHA Enterprise / Fraud Defense — QR challenge ═══════════
 * The QR-code challenge is a Fraud Defense feature (released 2026-07-24). It
 * requires a **Universal key** put on Google's QR allowlist, and the challenge
 * type is chosen SERVER-SIDE by the key's `challenge_rule_groups` policy — there
 * is no client API to request a QR challenge.
 *
 * The SDK reveals it by toggling these classes on the widget:
 *   recaptchaJavascriptChallengeQrCodeVisible
 *   recaptchaJavascriptChallengeQrCodeHidden
 *
 * so this panel renders the Enterprise widget and detects the QR UI as it
 * appears, instead of falsely claiming it can force one.
 */
export function RecaptchaEnterprisePanel({ onDone }: { onDone: (ok: boolean) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<number | null>(null);
  const settledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<WidgetStatus>("loading");
  const [message, setMessage] = useState("Loading reCAPTCHA Enterprise…");
  const [qrVisible, setQrVisible] = useState(false);

  useEffect(() => {
    if (!RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY) return;
    let cancelled = false;
    let unwatch: (() => void) | null = null;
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
        const g = await waitForRecaptchaEnterprise();
        if (cancelled || !containerRef.current || !g) {
          if (!cancelled) {
            setStatus("error");
            setMessage("Could not load reCAPTCHA Enterprise. Check your connection and retry.");
          }
          return;
        }

        widgetIdRef.current = g.render(containerRef.current, {
          sitekey: RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY,
          size: "normal",
          // Policy Engine keys decide the challenge type server-side.
          callback: () => {
            setStatus("verified");
            setMessage("Success! Verifying…");
            later(() => settle(true), 600);
          },
          "error-callback": () => {
            if (settledRef.current) return;
            setStatus("error");
            setMessage("reCAPTCHA Enterprise error — please retry.");
            later(() => {
              if (cancelled) return;
              if (widgetIdRef.current !== null && window.grecaptcha?.enterprise) {
                try {
                  window.grecaptcha.enterprise.reset(widgetIdRef.current);
                } catch {
                  /* ignore */
                }
              }
              setStatus("ready");
              setMessage(qrHint());
            }, 1200);
          },
          "expired-callback": () => {
            if (settledRef.current) return;
            setStatus("ready");
            setMessage("Challenge expired — please verify again.");
          },
        });

        // Detect the QR UI the SDK reveals when the server picked a QR challenge.
        unwatch = watchForQrChallenge(containerRef.current, (visible) => {
          if (cancelled) return;
          setQrVisible(visible);
          if (visible) setMessage("QR code challenge — scan it with your mobile device to continue.");
        });

        setStatus("ready");
        setMessage(qrHint());
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not load reCAPTCHA Enterprise. Check your connection and retry.");
        }
      }
    })();

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
      unwatch?.();
      widgetIdRef.current = null;
      clearRecaptchaEnterprise(containerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY) {
    return (
      <WidgetNotConfigured provider="reCAPTCHA Enterprise" envVar="NEXT_PUBLIC_RECAPTCHA_UNIVERSAL_KEY" />
    );
  }

  return (
    <div className="g-recaptcha-wrap">
      <div className="g-recaptcha-head">
        <RecaptchaBadge />
        <span className="g-recaptcha-head-label">reCAPTCHA</span>
        <span className="g-recaptcha-ent-badge">ENTERPRISE</span>
      </div>

      <div className="g-recaptcha-mount">
        <div ref={containerRef} className="g-recaptcha-slot" />
      </div>

      {qrVisible && (
        <p className="g-recaptcha-qr" role="status">
          QR challenge detected — scan the code with your phone.
        </p>
      )}

      <p
        className={`g-recaptcha-status${
          status === "error" ? " g-recaptcha-status-error" : status === "verified" ? " g-recaptcha-status-ok" : ""
        }`}
      >
        {message}
      </p>

      {!RECAPTCHA_ENTERPRISE_CONFIGURED && RECAPTCHA_ENTERPRISE_USING_FALLBACK && (
        <p className="g-recaptcha-note">
          Rendering with the classic v2 sitekey. QR challenges need a <strong>Universal key</strong> on Google&apos;s
          QR allowlist, and Policy Engine requires a <strong>billing account</strong> on the Cloud project — set{" "}
          <code>NEXT_PUBLIC_RECAPTCHA_UNIVERSAL_KEY</code>.
        </p>
      )}
    </div>
  );
}

/** Context-aware hint: QR cannot even be requested without a Universal key. */
function qrHint(): string {
  if (!RECAPTCHA_ENTERPRISE_CONFIGURED) {
    return "Please verify you are human. QR challenges need a Universal key on a billed project.";
  }
  if (!RECAPTCHA_UNIVERSAL_KEY) {
    return "Please verify you are human.";
  }
  return "Please verify you are human. Your key's policy decides visual, audio or QR.";
}
