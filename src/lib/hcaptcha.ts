/**
 * Real hCaptcha loader + helpers.
 *
 * Loads the official hCaptcha JS API (`js.hcaptcha.com/1/api.js`) once and
 * exposes the global `hcaptcha` object for explicit widget rendering.
 *
 * The sitekey MUST come from `NEXT_PUBLIC_HCAPTCHA_SITEKEY` (a real key).
 * There is intentionally NO test-key fallback — hCaptcha's public test key
 * always passes without a real challenge.
 *
 *   Get a key: https://dashboard.hcaptcha.com/sites
 *   Server verify: https://api.hcaptcha.com/siteverify
 */

export const HCAPTCHA_SITEKEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? "";

/** True when a real hCaptcha sitekey is configured. */
export const HCAPTCHA_CONFIGURED = HCAPTCHA_SITEKEY.length > 0;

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
