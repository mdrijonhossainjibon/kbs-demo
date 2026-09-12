/**
 * Real Cloudflare Turnstile loader + helpers.
 *
 * Loads the official Turnstile JS API
 * (`challenges.cloudflare.com/turnstile/v0/api.js`) once and exposes the global
 * `turnstile` object for explicit widget rendering.
 *
 * The sitekey MUST come from `NEXT_PUBLIC_TURNSTILE_SITEKEY` (a real key).
 * There is intentionally NO test-key fallback — Cloudflare's public test keys
 * auto-pass (or auto-block) without a real challenge.
 *
 *   Get a key: https://dash.cloudflare.com/?to=/:account/turnstile
 *   Server verify: https://challenges.cloudflare.com/turnstile/v0/siteverify
 */

export const TURNSTILE_SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY ?? "";

/** True when a real Turnstile sitekey is configured. */
export const TURNSTILE_CONFIGURED = TURNSTILE_SITEKEY.length > 0;

export interface TurnstileInstance {
  render: (container: HTMLElement | string, options: Record<string, unknown>) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
  getResponse: (widgetId?: string) => string | undefined;
  execute: (container: HTMLElement | string, options?: Record<string, unknown>) => void;
  ready: (cb: () => void) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileInstance;
    __onTurnstileLoad?: () => void;
  }
}

let loader: Promise<void> | null = null;

/** Ensure the Turnstile script is loaded (idempotent, safe to call repeatedly). */
export function loadTurnstile(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-loader="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Turnstile script failed to load")));
      return;
    }

    window.__onTurnstileLoad = () => resolve();

    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__onTurnstileLoad";
    script.async = true;
    script.defer = true;
    script.dataset.turnstileLoader = "1";
    script.onerror = () => reject(new Error("Turnstile script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/** Resolve once the Turnstile widget API is actually callable. */
export async function waitForTurnstile(timeoutMs = 6000): Promise<TurnstileInstance | null> {
  await loadTurnstile().catch(() => {});
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (window.turnstile?.render) return window.turnstile;
    await new Promise((r) => setTimeout(r, 50));
  }
  return window.turnstile?.render ? window.turnstile : null;
}
