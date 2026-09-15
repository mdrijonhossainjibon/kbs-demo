/**
 * Real AWS WAF CAPTCHA loader + helpers.
 *
 * Loads the AWS WAF CAPTCHA JS API from the customer-specific CloudFront
 * endpoint (`<id>.edge.captcha-sdk.awswaf.com/<id>/jsapi.js`) once and exposes
 * the global `AwsWafCaptcha` object for explicit widget rendering.
 *
 * The script URL and the API key are both generated in the AWS WAF console
 * (Application integration → CAPTCHA integration → "CloudFront JavaScript tag"
 * + "Generate API key") and MUST come from:
 *
 *   NEXT_PUBLIC_AWS_WAF_CAPTCHA_URL
 *   NEXT_PUBLIC_AWS_WAF_CAPTCHA_API_KEY
 *
 * There is intentionally NO fallback: the AWS WAF CAPTCHA is bound to the
 * issuing AWS account, the generated key AND the registered domain, so a
 * shared/example key can render the widget but can never validate.
 *
 * ── Verified against the shipped SDK source (jsapi.js + challenge.js) ────────
 *
 * jsapi.js exports exactly ONE public object:
 *
 *   window.AwsWafCaptcha = { renderCaptcha(container, options) }
 *
 * `renderCaptcha` validates the container, creates an `<awswaf-captcha>` custom
 * element, assigns `config = options`, clears the container and appends. There is
 * NO `hideCaptcha()` and NO `getCaptchaType()` in the SDK — cleanup is done by
 * removing the rendered element (which is why the panel is keyed for remount).
 *
 * Options the SDK actually reads out of the options object:
 *   apiKey, onLoad, onSuccess, onSuccessVoucher, onError, onFailure,
 *   dynamicWidth, width, visualSolutionsRequired, audioSolutionsRequired,
 *   id, locale, skipInitialScreen
 *
 * On success the SDK calls
 *   ChallengeScript.submitCaptcha(voucher) → AwsWafIntegration.getToken()
 * and then invokes `onSuccess(token)`, plus `onSuccessVoucher(voucher)` first.
 *
 * jsapi.js then lazy-loads the heavy `challenge.js`, which registers:
 *   window.AwsWafIntegration = {
 *     getToken(options?), hasToken(), forceRefreshToken(), checkForceRefresh(),
 *     saveReferrer(), forceStartBackgroundRefresh(),
 *   }
 *   window.ChallengeScript    = { submitCaptcha(voucher), renderCaptcha(...) }
 *
 * `challenge.js` stores the token in the `aws-waf-token` cookie (domain taken
 * from `awswaf:awsWafCookieDomainList` / `window.gokuProps`).
 *
 *   Docs: https://docs.aws.amazon.com/waf/latest/developerguide/waf-captcha-javascript-api.html
 */

export const AWS_WAF_CAPTCHA_URL = process.env.NEXT_PUBLIC_AWS_WAF_CAPTCHA_URL ?? "";
export const AWS_WAF_CAPTCHA_API_KEY = process.env.NEXT_PUBLIC_AWS_WAF_CAPTCHA_API_KEY ?? "";

/** True when both the SDK URL and the API key are configured. */
export const AWS_WAF_CAPTCHA_CONFIGURED =
  AWS_WAF_CAPTCHA_URL.length > 0 && AWS_WAF_CAPTCHA_API_KEY.length > 0;

/** Cookie the SDK writes once a challenge is solved. */
export const AWS_WAF_TOKEN_COOKIE = "aws-waf-token";

/** Error shape the SDK passes to `onError` / `onFailure`. */
export interface AwsWafCaptchaError {
  message?: string;
  stack?: string;
  [key: string]: unknown;
}

/**
 * Render options accepted by `AwsWafCaptcha.renderCaptcha`.
 * Mirrors the option names read by the shipped SDK — do not add fields the SDK
 * does not understand.
 */
export interface AwsWafCaptchaRenderOptions {
  /** API key generated in the AWS WAF console. Required. */
  apiKey: string;
  /** Called once the widget has finished rendering. */
  onLoad?: () => void;
  /** Called with the WAF token after a successful solve. */
  onSuccess?: (token: string) => void;
  /** Called with the raw challenge voucher, before `onSuccess`. */
  onSuccessVoucher?: (voucher: string) => void;
  /** Called when the challenge fails for a recoverable reason. */
  onError?: (error: AwsWafCaptchaError) => void;
  /** Called when the challenge cannot be completed at all. */
  onFailure?: (error: AwsWafCaptchaError) => void;
  /** Let the widget size itself to its container instead of a fixed width. */
  dynamicWidth?: boolean;
  /** Fixed widget width in px (ignored when `dynamicWidth` is true). */
  width?: number;
  /** Force a visual challenge with this many solutions required. */
  visualSolutionsRequired?: number;
  /** Force an audio challenge with this many solutions required. */
  audioSolutionsRequired?: number;
  /** Attach a caller-supplied id to the challenge request. */
  id?: string;
  /** Force a UI locale, e.g. "en_US". */
  locale?: string;
  /** Skip the SDK's initial info screen and go straight to the challenge. */
  skipInitialScreen?: boolean;
}

/** The one and only public surface of jsapi.js. */
export interface AwsWafCaptchaInstance {
  renderCaptcha: (container: HTMLElement | string, options: AwsWafCaptchaRenderOptions) => void;
}

/** Options accepted by `AwsWafIntegration.getToken`. */
export interface AwsWafGetTokenOptions {
  /** Force a fresh token even when a valid one is cached. */
  awsWafForceRefresh?: boolean;
}

/** Registered by challenge.js once the heavy bundle has loaded. */
export interface AwsWafIntegrationInstance {
  /** Resolve the current WAF token (fetches one when missing/expired). */
  getToken: (options?: AwsWafGetTokenOptions) => Promise<string>;
  /** Synchronous check for a cached token. */
  hasToken: () => boolean;
  /** Discard the cached token and acquire a new one. */
  forceRefreshToken: () => Promise<void>;
  /** True when the SDK wants the token refreshed. */
  checkForceRefresh: () => Promise<boolean>;
  /** Persist the current document referrer for the challenge request. */
  saveReferrer: () => void;
  /** Start the SDK's background token-refresh loop. */
  forceStartBackgroundRefresh: () => void;
}

/** Registered by challenge.js alongside AwsWafIntegration. */
export interface AwsWafChallengeScript {
  submitCaptcha: (voucher: string) => Promise<unknown>;
  renderCaptcha: (container: HTMLElement | string, callback: (voucher: string) => void) => void;
}

declare global {
  interface Window {
    AwsWafCaptcha?: AwsWafCaptchaInstance;
    AwsWafIntegration?: AwsWafIntegrationInstance;
    ChallengeScript?: AwsWafChallengeScript;
  }
}

let loader: Promise<void> | null = null;

/** Ensure the AWS WAF captcha script is loaded (idempotent, safe to call repeatedly). */
export function loadAwsWafCaptcha(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.AwsWafCaptcha?.renderCaptcha) return Promise.resolve();
  if (!AWS_WAF_CAPTCHA_CONFIGURED) return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-aws-waf-loader="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("AWS WAF captcha script failed to load")));
      return;
    }

    // The SDK is a classic script: it captures `document.currentScript` at
    // evaluation time to derive the challenge.js prefix, so we must NOT
    // double-load it and must keep the URL pointing at the WAF endpoint.
    const script = document.createElement("script");
    script.src = AWS_WAF_CAPTCHA_URL;
    script.async = false;
    script.defer = true;
    script.dataset.awsWafLoader = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("AWS WAF captcha script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/**
 * Resolve once `AwsWafCaptcha.renderCaptcha` is actually callable. The SDK
 * assigns the global at the very end of its IIFE, which can lag the `load`
 * event, so we poll instead of trusting the load promise alone.
 */
export async function waitForAwsWafCaptcha(timeoutMs = 8000): Promise<AwsWafCaptchaInstance | null> {
  const started = Date.now();
  void loadAwsWafCaptcha().catch(() => {});
  while (Date.now() - started < timeoutMs) {
    if (typeof window.AwsWafCaptcha?.renderCaptcha === "function") return window.AwsWafCaptcha;
    await new Promise((r) => setTimeout(r, 50));
  }
  return typeof window.AwsWafCaptcha?.renderCaptcha === "function" ? window.AwsWafCaptcha : null;
}

/**
 * Resolve once `AwsWafIntegration` is available. `jsapi.js` lazy-loads
 * `challenge.js` (≈670 KB) after the widget renders, so this can take longer
 * than `waitForAwsWafCaptcha`.
 */
export async function waitForAwsWafIntegration(timeoutMs = 15000): Promise<AwsWafIntegrationInstance | null> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (typeof window.AwsWafIntegration?.getToken === "function") return window.AwsWafIntegration;
    await new Promise((r) => setTimeout(r, 100));
  }
  return typeof window.AwsWafIntegration?.getToken === "function" ? window.AwsWafIntegration : null;
}

/**
 * Read the current WAF token. Prefers the live `AwsWafIntegration.getToken()`
 * (which refreshes when needed) and falls back to the `aws-waf-token` cookie
 * that `challenge.js` writes — useful when only the cookie is present.
 */
export async function getAwsWafToken(options?: AwsWafGetTokenOptions): Promise<string | null> {
  const integration = await waitForAwsWafIntegration(3000);
  if (integration) {
    try {
      const token = await integration.getToken(options);
      if (token) return token;
    } catch {
      /* fall through to the cookie */
    }
  }
  return readAwsWafTokenCookie();
}

/** Read the `aws-waf-token` cookie directly (empty string when absent). */
export function readAwsWafTokenCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${AWS_WAF_TOKEN_COOKIE}=([^;]*)`));
  if (!match) return null;
  const raw = match[1];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Remove everything a previous `renderCaptcha` call put inside `container`.
 *
 * The SDK exposes no teardown API, so the only reliable cleanup is dropping the
 * `<awswaf-captcha>` element (and its shadow root) it appended. React unmounts
 * the container anyway, but this keeps the DOM clean when a panel is reused.
 */
export function clearAwsWafCaptcha(container: HTMLElement | null): void {
  if (!container) return;
  try {
    container.replaceChildren();
  } catch {
    /* ignore — element already detached */
  }
}
