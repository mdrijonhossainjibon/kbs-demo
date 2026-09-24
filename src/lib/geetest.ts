/**
 * Real GeeTest v4 loader + helpers.
 *
 * Loads the official GeeTest v4 API (`static.geetest.com/v4/gt4.js`) once and
 * exposes the global `initGeetest4` initializer.
 *
 * The captcha id MUST come from `NEXT_PUBLIC_GEETEST_CAPTCHA_ID`. There is
 * intentionally NO bundled fallback for production use — the id is bound to the
 * GeeTest account/domain. The value below is GeeTest's own public demo id, used
 * only when the env var is empty so the demo gallery still shows a real slider.
 *
 *   Get an id: https://console.geetest.com/
 *   Server verify: https://gcaptcha4.geetest.com/validate
 */

export const GEETEST_CAPTCHA_ID =
  process.env.NEXT_PUBLIC_GEETEST_CAPTCHA_ID ?? "";

/**
 * GeeTest's public demo captcha id, straight from their official demo page
 * (`gt4.geetest.com/demov4/slide-float-en.html`). It renders a REAL v4 slider
 * challenge; it is only a fallback for local demo purposes.
 */
export const GEETEST_DEMO_CAPTCHA_ID = "54088bb07d2df3c46b79f80300b0abbe";

/** The id actually used: the configured one, else GeeTest's public demo id. */
export const GEETEST_EFFECTIVE_CAPTCHA_ID = GEETEST_CAPTCHA_ID || GEETEST_DEMO_CAPTCHA_ID;

/** True when a captcha id is available (configured or the public demo one). */
export const GEETEST_CONFIGURED = GEETEST_EFFECTIVE_CAPTCHA_ID.length > 0;

/** GeeTest v4 product flavours. */
export type GeetestProduct = "float" | "popup" | "bind";

export interface GeetestValidateResult {
  lot_number: string;
  captcha_output: string;
  pass_token: string;
  gen_time: string;
  captcha_id?: string;
}

export interface GeetestCaptchaInstance {
  /** Insert the widget into a container (selector or element). */
  appendTo: (target: HTMLElement | string) => void;
  /** Show the challenge (for `product: "bind"` flows). */
  showCaptcha: () => void;
  /** Show the boxed challenge. */
  showBox: () => void;
  /** Validation payload, or false when not yet solved. */
  getValidate: () => GeetestValidateResult | false;
  /** Full result set including the raw `seccode`. */
  getAllData: () => unknown;
  /** Reset the widget to its initial state. */
  reset: () => void;
  /** Tear the widget down. */
  destroy: () => void;
  onSuccess: (cb: () => void) => void;
  onError: (cb: (error: unknown) => void) => void;
  onClose: (cb: () => void) => void;
  onNext: (cb: () => void) => void;
  onReady: (cb: () => void) => void;
}

export interface GeetestInitOptions {
  captchaId: string;
  product?: GeetestProduct;
  language?: string;
  riskType?: string;
  protocol?: string;
  timeout?: number;
  /** Randomise the challenge key (vendor option for consecutive challenges). */
  randomKey?: boolean;
  /** Requery server config on each init — needed for fresh bind-mode sessions. */
  refresh?: boolean;
  /** Scale factor for the widget. */
  rem?: number;
  nativeButton?: { width: string; height: string };
  hideBar?: Array<"close" | "refresh">;
}

export type GeetestInit = (
  options: GeetestInitOptions,
  callback: (captcha: GeetestCaptchaInstance) => void,
) => void;

declare global {
  interface Window {
    initGeetest4?: GeetestInit;
  }
}

const GT4_SRC = "https://static.geetest.com/v4/gt4.js";

let loader: Promise<void> | null = null;

/** Ensure the GeeTest v4 script is loaded (idempotent, safe to call repeatedly). */
export function loadGeetest(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (typeof window.initGeetest4 === "function") return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-geetest-loader="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("GeeTest script failed to load")));
      return;
    }

    const script = document.createElement("script");
    script.src = GT4_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.geetestLoader = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("GeeTest script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/** Resolve once `initGeetest4` is actually callable. */
export async function waitForGeetest(timeoutMs = 10000): Promise<GeetestInit | null> {
  await loadGeetest().catch(() => {});
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (typeof window.initGeetest4 === "function") return window.initGeetest4;
    await new Promise((r) => setTimeout(r, 50));
  }
  return typeof window.initGeetest4 === "function" ? window.initGeetest4 : null;
}
