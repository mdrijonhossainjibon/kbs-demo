/**
 * Google reCAPTCHA **Enterprise / Fraud Defense** loader + QR-challenge support.
 *
 * ── Why a separate loader from `recaptcha.ts` ──────────────────────────────
 *
 * The QR-code challenge is NOT available through the classic `api.js`. Google
 * shipped it as part of Fraud Defense (formerly reCAPTCHA Enterprise), under the
 * "Policy Engine" / "Universal key" feature set:
 *
 *   Fraud Defense release notes, 2026-07-24
 *   "A new AI-resistant QR code challenge is available."
 *
 *   Configure challenge policies
 *   "QR code challenges: Ask users to scan a QR code with their mobile device to
 *    solve a challenge. Your Universal key must be on an allowlist to use this
 *    feature. To add your Universal key to the allowlist, contact the Fraud
 *    Defense team at fraud-defense@google.com"
 *
 * ── There is NO client-side "show me a QR challenge" API ───────────────────
 *
 * The challenge type is chosen server-side by the key's `challenge_rule_groups`
 * policy (`challenge.difficulty`). The client SDK merely REVEALS the QR UI when
 * the backend returns it, by toggling two CSS classes on the challenge widget:
 *
 *   recaptchaJavascriptChallengeQrCodeVisible
 *   recaptchaJavascriptChallengeQrCodeHidden
 *
 * (Verified in the shipped bundle `recaptcha__en.js`.) So this module renders
 * the widget and OBSERVES which challenge the server chose, rather than trying
 * to force one.
 *
 * ── Requirements to actually see a QR challenge ────────────────────────────
 *
 *   1. Billing enabled on the Google Cloud project.
 *   2. A **Universal key** (not a classic v2/v3 key) — Policy Engine feature.
 *   3. That key added to Google's QR allowlist (email fraud-defense@google.com).
 *   4. A challenge policy whose rule triggers a challenge for the action.
 *
 *   Docs: https://docs.cloud.google.com/recaptcha/docs/select-challenge-types
 *         https://docs.cloud.google.com/recaptcha/docs/challenge-policies
 *         https://docs.cloud.google.com/recaptcha/docs/install-universal-keys-web-pages
 *   Verify: https://recaptchaenterprise.googleapis.com/v1/projects/PROJECT/assessments
 */

/** Universal key from the Google Cloud console (Policy Engine key). */
export const RECAPTCHA_UNIVERSAL_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_UNIVERSAL_KEY ?? "";

/**
 * Classic v2 sitekey, used only as a rendering fallback so the widget shows
 * something while a Universal key is being set up. A classic key can never
 * produce a QR challenge.
 */
export const RECAPTCHA_ENTERPRISE_FALLBACK_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITEKEY ?? "";

/** The key the panel renders with: the Universal key, else the classic fallback. */
export const RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY =
  RECAPTCHA_UNIVERSAL_KEY || RECAPTCHA_ENTERPRISE_FALLBACK_KEY;

/** True when a Universal key is present, i.e. QR challenges are even possible. */
export const RECAPTCHA_ENTERPRISE_CONFIGURED = RECAPTCHA_UNIVERSAL_KEY.length > 0;

/** True when only the classic v2 sitekey is available (QR impossible). */
export const RECAPTCHA_ENTERPRISE_USING_FALLBACK =
  !RECAPTCHA_ENTERPRISE_CONFIGURED && RECAPTCHA_ENTERPRISE_FALLBACK_KEY.length > 0;

import type { GrecaptchaEnterpriseInstance } from "@/lib/grecaptcha-types";

export type { GrecaptchaEnterpriseInstance } from "@/lib/grecaptcha-types";

/** CSS class the SDK adds to the challenge widget when it shows a QR code. */
export const QR_VISIBLE_CLASS = "recaptchaJavascriptChallengeQrCodeVisible";

/** CSS class the SDK adds when the QR code is hidden. */
export const QR_HIDDEN_CLASS = "recaptchaJavascriptChallengeQrCodeHidden";

const ENTERPRISE_SRC = "https://www.google.com/recaptcha/enterprise.js";
const SCRIPT_ID = "recaptcha-enterprise-loader";

let loader: Promise<void> | null = null;

/** Ensure the Enterprise script is loaded (idempotent, safe to call repeatedly). */
export function loadRecaptchaEnterprise(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.grecaptcha?.enterprise?.render) return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("reCAPTCHA Enterprise script failed to load")));
      return;
    }

    // `render=explicit` keeps the SDK from auto-scanning the page, and `onload`
    // gives us a deterministic "library ready" signal.
    window.__onRecaptchaEnterpriseLoad = () => resolve();

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = `${ENTERPRISE_SRC}?render=explicit&onload=__onRecaptchaEnterpriseLoad`;
    script.async = true;
    script.defer = true;
    script.onerror = () => reject(new Error("reCAPTCHA Enterprise script failed to load"));
    document.head.appendChild(script);
  });

  return loader;
}

/**
 * Resolve once `grecaptcha.enterprise` is usable. The documented way to wait is
 * `grecaptcha.enterprise.ready(cb)`, but the instance is attached a beat after
 * the script's onload, so we poll for it first.
 */
export async function waitForRecaptchaEnterprise(
  timeoutMs = 8000,
): Promise<GrecaptchaEnterpriseInstance | null> {
  await loadRecaptchaEnterprise().catch(() => {});
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const ent = window.grecaptcha?.enterprise;
    if (ent?.render) {
      // Honour the vendor's own readiness contract as well.
      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        try {
          ent.ready(done);
        } catch {
          done();
        }
        setTimeout(done, 1500);
      });
      return ent;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return window.grecaptcha?.enterprise?.render ? window.grecaptcha.enterprise : null;
}

/**
 * Watch the widget subtree for the SDK's QR-code visibility classes.
 *
 * Returns a disposer. The SDK only toggles these classes when the SERVER chose a
 * QR challenge, so this is the only reliable client-side signal that a QR code
 * was actually shown.
 */
export function watchForQrChallenge(
  container: HTMLElement,
  onChange: (visible: boolean) => void,
): () => void {
  if (typeof MutationObserver === "undefined") return () => {};

  const check = () => {
    const visible = !!container.querySelector(`.${QR_VISIBLE_CLASS}`) || container.classList.contains(QR_VISIBLE_CLASS);
    onChange(visible);
  };

  const observer = new MutationObserver(check);
  observer.observe(container, { attributes: true, subtree: true, attributeFilter: ["class"] });
  check();

  return () => observer.disconnect();
}

/**
 * Detach any widget the SDK mounted inside `container`.
 *
 * Enterprise exposes `reset` but no destroy, so on unmount we drop the injected
 * iframe wrapper and clear the container.
 */
export function clearRecaptchaEnterprise(container: HTMLElement | null): void {
  if (!container) return;
  try {
    container.querySelectorAll("iframe").forEach((f) => f.remove());
    container.replaceChildren();
  } catch {
    /* element already detached */
  }
}
