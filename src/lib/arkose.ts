/**
 * Real Arkose Labs (FunCAPTCHA) loader + helpers.
 *
 * ── How this SDK actually loads (verified against v2.18.1 api.js) ──────────
 *
 * `api.js` exposes NO stable global. The object it publishes is suffixed with a
 * per-build hash (e.g. `arkoseLabsClientApibc3a484d`), so `ArkoseEnforcement`
 * and friends are NOT reliable names. The documented integration is instead:
 *
 *  1. Declare a global callback function name in `window`.
 *  2. Load `api.js` with `data-callback="<thatName>"`.
 *  3. The SDK calls it with its API object `{ setup, run, reset, setConfig,
 *     version }`.
 *  4. Call `api.setConfig({...})` / `api.setup({...})`.
 *
 * The SDK also auto-discovers targets via the DOM attribute
 * `[data-arkose-public-key="<key>"]` (prefix `arkose`), used by `setup` to find
 * the container when no `selector` is given.
 *
 * ── Keyless (demo) mode ────────────────────────────────────────────────────
 *
 * The SDK tracks `isKeyless: !publicKey`, and Arkose's own demo playground at
 * `demo.arkoselabs.com` supplies NO public key at all — it just loads `api.js`
 * with a `data-callback` and calls
 * `enforcement.setConfig({ selector, mode: "inline" })`.
 *
 * That is why this module supports a demo mode: with no
 * `NEXT_PUBLIC_ARKOSE_PUBLIC_KEY` we omit the key entirely and let Arkose run
 * its keyless enforcement. Real production use still requires a public key
 * registered for your own domain.
 *
 * ── Keys are domain-locked ─────────────────────────────────────────────────
 *
 * A public key only works from the domain registered with Arkose Labs. From an
 * unregistered origin the enforcement endpoint rejects the request. That is
 * expected behaviour, not a bug in this integration.
 *
 *   Docs:  https://docs.arkoselabs.com/
 *   Demo:  https://demo.arkoselabs.com/
 */

export const ARKOSE_PUBLIC_KEY = process.env.NEXT_PUBLIC_ARKOSE_PUBLIC_KEY ?? "";

/**
 * Base host for the enforcement API. The public key is part of the PATH
 * (`/v2/<publicKey>/api.js`) — that is how the official examples load it, and
 * the key-in-path build is a different, key-aware bundle.
 */
export const ARKOSE_API_ORIGIN =
  process.env.NEXT_PUBLIC_ARKOSE_API_ORIGIN ?? "https://client-api.arkoselabs.com";

/**
 * True when a public key is configured. When false we still load the SDK's
 * keyless bundle (the same way `demo.arkoselabs.com` works).
 */
export const ARKOSE_KEY_CONFIGURED = ARKOSE_PUBLIC_KEY.length > 0;

/**
 * True when Arkose can be attempted at all. Always true: the panel renders in
 * keyless mode too, and additionally accepts a runtime key (Arkose keys are
 * domain-locked, so a key for your own host may be needed).
 */
export const ARKOSE_CONFIGURED = true;

/**
 * Payload Arkose passes to `onCompleted`. Verified against the official
 * react-example (`onCompleted(response)` → `response.token`) — it is an object,
 * NOT a bare token string.
 */
export interface ArkoseCompletedResponse {
  token: string;
  [key: string]: unknown;
}

/** Payload Arkose passes to `onError` / `onFailed`. */
export interface ArkoseErrorResponse {
  error?: { error?: string; [key: string]: unknown } | string;
  [key: string]: unknown;
}

export type ArkoseMode = "lightbox" | "inline";

export interface ArkoseSetupConfig {
  /** Omit entirely for keyless mode (the SDK tracks `isKeyless`). */
  publicKey?: string;
  selector?: string;
  mode?: ArkoseMode;
  language?: string;
  theme?: string;
  isSDK?: boolean;
  noIframe?: boolean;
  accessibilitySettings?: Record<string, unknown>;
  styleTheme?: string;
  /** Fired with the completed response once the challenge is solved. */
  onCompleted?: (response: ArkoseCompletedResponse) => void;
  /** Fired when the challenge is shown. */
  onShow?: () => void;
  /** Fired once the challenge iframe has rendered. */
  onShown?: () => void;
  /** Fired when the SDK is ready. */
  onReady?: () => void;
  /** Fired when the challenge is hidden by the user. */
  onHide?: () => void;
  /** Fired on reset. */
  onReset?: () => void;
  /** Fired when the challenge cannot be completed. */
  onError?: (response: ArkoseErrorResponse) => void;
  /** Non-fatal problem. */
  onWarning?: (warning: unknown) => void;
  /** Fatal failure (e.g. the public key is denied for this domain). */
  onFailed?: (response: ArkoseErrorResponse) => void;
  /** Gives the host a chance to supply extra request data. */
  onDataRequest?: (data: unknown) => void;
  /** Arkose decided not to challenge this session. */
  onSuppress?: () => void;
}

/** The API object the SDK hands to the `data-callback` function. */
export interface ArkoseEnforcementApi {
  /** Configure and (for inline mode) render the enforcement iframe. */
  setup: (config: ArkoseSetupConfig) => void;
  /** Re-run the challenge with the current config. */
  run: (config?: ArkoseSetupConfig) => void;
  /** Reset the widget to its initial state. */
  reset: () => void;
  /** Merge additional settings. */
  setConfig: (config: Partial<ArkoseSetupConfig>) => void;
  /** SDK version string. */
  version?: string;
}

declare global {
  interface Window {
    /** Holds the callback the SDK invokes with its API object. */
    [key: string]: unknown;
  }
}

type ArkoseResolver = (api: ArkoseEnforcementApi | null) => void;

/**
 * The SDK calls back into a single global name, so only ONE Arkose API instance
 * can be live per page. We therefore key the cache by the public key actually
 * used: switching keys requires a fresh script (each key gets its own bundle).
 */
const CALLBACK_NAME = "__captaskArkoseCallback";

let loader: Promise<ArkoseEnforcementApi | null> | null = null;
let loaderKey: string | null = null;
let loaderResult: ArkoseEnforcementApi | null = null;
const pending: ArkoseResolver[] = [];

function installCallback() {
  window[CALLBACK_NAME] = (api: ArkoseEnforcementApi) => {
    loaderResult = api ?? null;
    const waiters = pending.splice(0, pending.length);
    waiters.forEach((resolve) => resolve(loaderResult));
  };
}

/** Script URL for a specific key (`/v2/<key>/api.js`, or keyless `/v2/api.js`). */
export function arkoseApiUrl(publicKey: string): string {
  return publicKey
    ? `${ARKOSE_API_ORIGIN}/v2/${publicKey}/api.js`
    : `${ARKOSE_API_ORIGIN}/v2/api.js`;
}

/**
 * Load the Arkose enforcement API and resolve with its API object.
 *
 * `publicKey` defaults to the configured key. Passing a different key tears the
 * previous script down first, because the SDK publishes one global per page and
 * each key is served as its own bundle.
 *
 * Never rejects: a denied/blocked key is a normal runtime condition, so callers
 * fall back to `null` and render an error state instead of crashing.
 */
export function loadArkose(publicKey: string = ARKOSE_PUBLIC_KEY): Promise<ArkoseEnforcementApi | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (loaderResult && loaderKey === publicKey) return Promise.resolve(loaderResult);
  if (loader && loaderKey === publicKey) return loader;

  // A different key needs a clean slate: the old globals would win otherwise.
  if (loaderKey !== null && loaderKey !== publicKey) {
    document.querySelectorAll('script[data-arkose-loader="1"]').forEach((s) => s.remove());
    loaderResult = null;
    loader = null;
  }
  loaderKey = publicKey;

  loader = new Promise<ArkoseEnforcementApi | null>((resolve) => {
    pending.push(resolve);

    const existing = document.querySelector<HTMLScriptElement>('script[data-arkose-loader="1"]');
    if (existing) return;

    // The callback must exist before the script evaluates.
    installCallback();

    const script = document.createElement("script");
    script.src = arkoseApiUrl(publicKey);
    script.async = true;
    script.defer = true;
    script.dataset.arkoseLoader = "1";
    // `data-callback` is how the SDK finds its callback. The key normally lives
    // in the script PATH; the attribute is a documented extra.
    script.setAttribute("data-callback", CALLBACK_NAME);
    if (publicKey) script.setAttribute("data-arkose-public-key", publicKey);
    script.onerror = () => {
      // Network failure — release waiters so the UI can show an error state.
      const waiters = pending.splice(0, pending.length);
      waiters.forEach((r) => r(null));
    };
    document.head.appendChild(script);
  });

  return loader;
}

/** Resolve with the Arkose API object once it is available (or `null`). */
export async function waitForArkose(
  timeoutMs = 12000,
  publicKey: string = ARKOSE_PUBLIC_KEY,
): Promise<ArkoseEnforcementApi | null> {
  if (loaderResult && loaderKey === publicKey) return loaderResult;
  const started = Date.now();
  const api = await Promise.race([
    loadArkose(publicKey),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
  ]);
  if (api) return api;
  // Late arrival: the script may still be executing.
  while (Date.now() - started < timeoutMs) {
    if (loaderResult && loaderKey === publicKey) return loaderResult;
    await new Promise((r) => setTimeout(r, 100));
  }
  return loaderResult;
}

/**
 * Tear down whatever the SDK injected for `container`: the enforcement sibling
 * node, the injected frames, and the `<div aria-hidden>` wrapper it wraps around
 * the slot. Safe to call when nothing was rendered.
 */
export function clearArkose(container: HTMLElement | null): void {
  if (!container) return;
  try {
    const parent = container.parentElement;
    if (parent) {
      parent
        .querySelectorAll<HTMLElement>("[data-arkose-enforcement], .arkose-enforcement")
        .forEach((node) => node.remove());
      // The SDK wraps the slot in a generated div; drop empty leftovers only.
      parent.querySelectorAll<HTMLElement>("[class*='arkose-']").forEach((node) => {
        if (node !== container && node.childElementCount === 0) node.remove();
      });
    }
    container.replaceChildren();
  } catch {
    /* element already detached */
  }
}
