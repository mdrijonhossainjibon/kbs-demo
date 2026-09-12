/**
 * Real Google reCAPTCHA v2 loader + helpers.
 *
 * Loads the official reCAPTCHA JS API (`google.com/recaptcha/api.js`) once and
 * exposes the global `grecaptcha` object for explicit widget rendering.
 *
 * The sitekey MUST come from `NEXT_PUBLIC_RECAPTCHA_SITEKEY` (a real v2 checkbox
 * key). There is intentionally NO test-key fallback — Google's public test key
 * auto-passes without showing any challenge, which defeats the purpose here.
 *
 *   Get a key: https://www.google.com/recaptcha/admin/create (reCAPTCHA v2 → Checkbox)
 *   Server verify: https://www.google.com/recaptcha/api/siteverify
 */

export const RECAPTCHA_SITEKEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITEKEY ?? "";

/** True when a real reCAPTCHA sitekey is configured. */
export const RECAPTCHA_CONFIGURED = RECAPTCHA_SITEKEY.length > 0;

export interface GrecaptchaInstance {
  render: (container: HTMLElement | string, options: Record<string, unknown>) => number;
  reset: (widgetId?: number) => void;
  getResponse: (widgetId?: number) => string;
  ready: (cb: () => void) => void;
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaInstance;
    __onRecaptchaLoad?: () => void;
  }
}

let loader: Promise<void> | null = null;

/** Ensure the reCAPTCHA script is loaded (idempotent, safe to call repeatedly). */
export function loadRecaptcha(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.grecaptcha?.render) return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-recaptcha-loader="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("reCAPTCHA script failed to load")));
      return;
    }

    window.__onRecaptchaLoad = () => resolve();

    const script = document.createElement("script");
    script.src =
      "https://www.google.com/recaptcha/api.js?render=explicit&onload=__onRecaptchaLoad";
    script.async = true;
    script.defer = true;
    script.dataset.recaptchaLoader = "1";
    script.onerror = () => reject(new Error("reCAPTCHA script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/**
 * Resolve once the reCAPTCHA widget API is actually callable. The `onload`
 * callback can fire a moment before `render` is attached, so we poll briefly.
 */
export async function waitForRecaptcha(timeoutMs = 6000): Promise<GrecaptchaInstance | null> {
  await loadRecaptcha().catch(() => {});
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (window.grecaptcha?.render) return window.grecaptcha;
    await new Promise((r) => setTimeout(r, 50));
  }
  return window.grecaptcha?.render ? window.grecaptcha : null;
}
