/**
 * Real hCaptcha loader + helpers.
 *
 * Loads the official hCaptcha JS API (`js.hcaptcha.com/1/api.js`) once and
 * exposes the global `hcaptcha` object for explicit widget rendering.
 *
 * The sitekey comes from `NEXT_PUBLIC_HCAPTCHA_SITEKEY`. When it is empty we
 * fall back to hCaptcha's own published integration-test sitekey so the demo
 * still renders a real widget — that key never challenges and always returns
 * the same passcode, so it provides NO bot protection and must never be used in
 * production. The UI labels this state "Demo key".
 *
 *   Get a key: https://dashboard.hcaptcha.com/sites
 *   Server verify: https://api.hcaptcha.com/siteverify
 *   Docs (test keys): https://docs.hcaptcha.com/#integration-testing-test-keys
 */

export const HCAPTCHA_SITEKEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? "";

/**
 * hCaptcha's published integration-test sitekey ("Publisher or Pro" set).
 * It always produces the passcode `10000000-aaaa-bbbb-cccc-000000000001`,
 * which only verifies against the matching test secret.
 */
export const HCAPTCHA_DEMO_SITEKEY = "10000000-ffff-ffff-ffff-000000000001";

/**
 * hCaptcha's published integration-test secret. Verifies ONLY the demo
 * sitekey's passcode; it is not a real account secret.
 */
export const HCAPTCHA_DEMO_SECRET = "0x0000000000000000000000000000000000000000";

/** The sitekey actually used: the configured one, else the official demo key. */
export const HCAPTCHA_EFFECTIVE_SITEKEY = HCAPTCHA_SITEKEY || HCAPTCHA_DEMO_SITEKEY;

/** True when a sitekey is available (configured or the official demo key). */
export const HCAPTCHA_CONFIGURED = HCAPTCHA_EFFECTIVE_SITEKEY.length > 0;

/** True when only the public demo key is available (no real account key). */
export const HCAPTCHA_USING_DEMO_KEY = HCAPTCHA_SITEKEY.length === 0;

export interface HcaptchaInstance {
  render: (container: HTMLElement | string, options: Record<string, unknown>) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
  getResponse: (widgetId?: string) => string;
  execute: (widgetId?: string) => void;
}

declare global {
  interface Window {
    hcaptcha?: HcaptchaInstance;
    __onHcaptchaLoad?: () => void;
  }
}

let loader: Promise<void> | null = null;

/** Ensure the hCaptcha script is loaded (idempotent, safe to call repeatedly). */
export function loadHcaptcha(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.hcaptcha) return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-hcaptcha-loader="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("hCaptcha script failed to load")));
      return;
    }

    window.__onHcaptchaLoad = () => resolve();

    const script = document.createElement("script");
    script.src = "https://js.hcaptcha.com/1/api.js?render=explicit&onload=__onHcaptchaLoad";
    script.async = true;
    script.defer = true;
    script.dataset.hcaptchaLoader = "1";
    script.onerror = () => reject(new Error("hCaptcha script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/** Resolve once the hCaptcha widget API is actually callable. */
export async function waitForHcaptcha(timeoutMs = 6000): Promise<HcaptchaInstance | null> {
  await loadHcaptcha().catch(() => {});
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (window.hcaptcha?.render) return window.hcaptcha;
    await new Promise((r) => setTimeout(r, 50));
  }
  return window.hcaptcha?.render ? window.hcaptcha : null;
}
