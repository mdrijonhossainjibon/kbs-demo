/**
 * Shared `grecaptcha` typings.
 *
 * Google ships two flavours of the same global:
 *   - classic  : `google.com/recaptcha/api.js`        → v2 / v3 checkbox & score
 *   - enterprise: `google.com/recaptcha/enterprise.js` → Fraud Defense / Policy Engine
 *
 * Both attach to `window.grecaptcha`, and both surface their own sub-object, so
 * the Window augmentation lives here ONCE. Declaring it in each loader caused
 * "subsequent property declarations must have the same type" errors.
 */

/** Options accepted by `grecaptcha.render` (classic and enterprise). */
export interface GrecaptchaRenderOptions {
  sitekey: string;
  theme?: "light" | "dark";
  size?: "normal" | "compact" | "invisible";
  badge?: "bottomright" | "bottomleft" | "inline";
  tabindex?: number;
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (error?: unknown) => void;
  action?: string;
  [key: string]: unknown;
}

/** Classic `grecaptcha` surface (v2 checkbox / v3 score). */
export interface GrecaptchaInstance {
  render: (container: HTMLElement | string, options: GrecaptchaRenderOptions) => number;
  reset: (widgetId?: number) => void;
  getResponse: (widgetId?: number) => string;
  ready: (cb: () => void) => void;
  execute?: (sitekey: string, options?: { action?: string }) => Promise<string>;
}

/** `grecaptcha.enterprise` surface (Fraud Defense / Universal keys). */
export interface GrecaptchaEnterpriseInstance {
  ready: (cb: () => void) => void;
  render: (container: HTMLElement | string, options: GrecaptchaRenderOptions) => number;
  reset: (widgetId?: number) => void;
  getResponse: (widgetId?: number) => string;
  execute: (sitekey: string, options?: { action?: string }) => Promise<string>;
}

declare global {
  interface Window {
    /** Both flavours share this global; `enterprise` is present only when loaded. */
    grecaptcha?: GrecaptchaInstance & { enterprise?: GrecaptchaEnterpriseInstance };
    __onRecaptchaLoad?: () => void;
    __onRecaptchaEnterpriseLoad?: () => void;
  }
}
