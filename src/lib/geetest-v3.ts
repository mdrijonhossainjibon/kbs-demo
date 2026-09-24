/**
 * Real GeeTest v3 loader + helpers.
 *
 * v3 is a DIFFERENT protocol from v4 (see `@/lib/geetest`):
 *   - it uses the legacy loader `static.geetest.com/static/tools/gt.js`,
 *     which publishes the global `initGeetest` (NOT `initGeetest4`);
 *   - `initGeetest` requires a server-registered `challenge` alongside `gt`,
 *     so the challenge is fetched from our own `/api/geetest/register` route.
 *
 * The `gt` is public (it ships to the browser), but the private key used to
 * validate the `geetest_validate` payload is server-side only. Set
 * `NEXT_PUBLIC_GEETEST_V3_GT` to use your own account; when empty the demo
 * falls back to GeeTest's own public v3 demo endpoint so a real slider shows.
 *
 *   Get a gt: https://console.geetest.com/
 *   Server verify: https://api.geetest.com/validate.php
 */

/** The configured public gt, or "" to use GeeTest's public demo endpoint. */
export const GEETEST_V3_GT = process.env.NEXT_PUBLIC_GEETEST_V3_GT ?? "";

/** True when the v3 challenge can run (always — the demo endpoint is public). */
export const GEETEST_V3_CONFIGURED = true;

/** True when no own `gt` is set and GeeTest's public demo gt is used. */
export const GEETEST_V3_USING_DEMO_GT = GEETEST_V3_GT.length === 0;

/** Payload v3 hands back once the slider is solved. */
export interface GeetestV3Validate {
  geetest_challenge: string;
  geetest_validate: string;
  geetest_seccode: string;
}

/** GeeTest v3 product/animation styles. */
export type GeetestV3Product = "float" | "popup" | "custom" | "bind";

/** GeeTest v3 challenge forms, each served by its own register endpoint. */
export type GeetestV3Challenge = "slide" | "click" | "voice" | "icon" | "fullpage";

/** The captcha object passed to the `initGeetest` callback. */
export interface GeetestV3Instance {
  appendTo: (target: HTMLElement | string) => void;
  onReady: (cb: () => void) => void;
  onSuccess: (cb: () => void) => void;
  onError: (cb: () => void) => void;
  onClose: (cb: () => void) => void;
  onRefresh: (cb: () => void) => void;
  getValidate: () => GeetestV3Validate | false;
  getChallenge?: () => string;
  /** Show the challenge — the `bind` product uses this instead of `appendTo`. */
  verify: () => void;
  reset: () => void;
  destroy: () => void;
  product?: string;
}

export interface GeetestV3InitOptions {
  gt: string;
  challenge: string;
  offline?: boolean;
  new_captcha?: boolean;
  product?: GeetestV3Product;
  /** Required for `product: "custom"` — the pop-out challenge is centered here. */
  area?: string;
  next_width?: string;
  bg_color?: string;
  lang?: string;
  width?: string;
  https?: boolean;
  timeout?: number;
}

export type GeetestV3Init = (
  options: GeetestV3InitOptions,
  callback: (captcha: GeetestV3Instance) => void,
) => void;

declare global {
  interface Window {
    initGeetest?: GeetestV3Init;
  }
}

const GT3_SRC = "https://static.geetest.com/static/tools/gt.js";

let loader: Promise<void> | null = null;

/** Ensure the GeeTest v3 loader script is present (idempotent). */
export function loadGeetestV3(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (typeof window.initGeetest === "function") return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-geetest-v3-loader="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("GeeTest v3 script failed to load")));
      return;
    }

    const script = document.createElement("script");
    script.src = GT3_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.geetestV3Loader = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("GeeTest v3 script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/** Resolve once `initGeetest` is actually callable. */
export async function waitForGeetestV3(timeoutMs = 10000): Promise<GeetestV3Init | null> {
  await loadGeetestV3().catch(() => {});
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (typeof window.initGeetest === "function") return window.initGeetest;
    await new Promise((r) => setTimeout(r, 50));
  }
  return typeof window.initGeetest === "function" ? window.initGeetest : null;
}
