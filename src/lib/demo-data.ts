import type { LucideIcon } from "lucide-react";
import { Cpu, FileText, Image, MousePointerClick, Move, Puzzle, QrCode, ShieldCheck, Waves } from "lucide-react";
import { ARKOSE_CONFIGURED, ARKOSE_KEY_CONFIGURED } from "@/lib/arkose";
import { AWS_WAF_CAPTCHA_CONFIGURED } from "@/lib/awswaf";
import { GEETEST_CAPTCHA_ID, GEETEST_EFFECTIVE_CAPTCHA_ID } from "@/lib/geetest";
import { GEETEST_V3_GT } from "@/lib/geetest-v3";
import { HCAPTCHA_CONFIGURED, HCAPTCHA_USING_DEMO_KEY } from "@/lib/hcaptcha";
import { RECAPTCHA_CONFIGURED } from "@/lib/recaptcha";
import { RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY, RECAPTCHA_ENTERPRISE_CONFIGURED } from "@/lib/recaptcha-enterprise";
import { TURNSTILE_CONFIGURED } from "@/lib/turnstile";

/**
 * Demo gallery catalog.
 *
 * Mirrors the cap.guru /demo structure: a left menu of providers, each opening
 * its own demo panel.
 *
 * `configured` tells the truth about whether the demo can run a real challenge:
 *  - a real sitekey is present, OR
 *  - the provider ships a public demo key (GeeTest) — flagged `demoKey` so the
 *    UI says "Demo key" instead of "Live".
 */

export type DemoId =
  | "recaptcha"
  | "recaptcha-qr"
  | "hcaptcha"
  | "turnstile"
  | "aws"
  | "kbs"
  | "funcaptcha"
  | "geetest"
  | "geetest-v3"
  | "text";

export interface DemoEntry {
  id: DemoId;
  label: string;
  /** Short one-liner shown under the panel title. */
  blurb: string;
  icon: LucideIcon;
  /** Env vars that must be set to use your own account/domain. */
  configuredEnvVars: string[];
  /** True when the demo can run a real challenge right now. */
  configured: boolean;
  /** True when `configured` relies on the vendor's public demo credentials. */
  demoKey?: boolean;
}

export const DEMO_ENTRIES: DemoEntry[] = [
  {
    id: "recaptcha",
    label: "Google reCAPTCHA",
    blurb: "reCAPTCHA v2 checkbox widget, rendered by Google.",
    icon: ShieldCheck,
    configuredEnvVars: ["NEXT_PUBLIC_RECAPTCHA_SITEKEY"],
    configured: RECAPTCHA_CONFIGURED,
  },
  {
    id: "recaptcha-qr",
    label: "reCAPTCHA QR",
    blurb: "Fraud Defense QR-code challenge. Requires a Universal key on Google's QR allowlist.",
    icon: QrCode,
    configuredEnvVars: ["NEXT_PUBLIC_RECAPTCHA_UNIVERSAL_KEY"],
    configured: RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY.length > 0,
    demoKey: !RECAPTCHA_ENTERPRISE_CONFIGURED && RECAPTCHA_ENTERPRISE_EFFECTIVE_KEY.length > 0,
  },
  {
    id: "hcaptcha",
    label: "hCaptcha",
    blurb: "hCaptcha checkbox widget, rendered by Intuition Machines.",
    icon: ShieldCheck,
    configuredEnvVars: ["NEXT_PUBLIC_HCAPTCHA_SITEKEY"],
    configured: HCAPTCHA_CONFIGURED,
    demoKey: HCAPTCHA_USING_DEMO_KEY,
  },
  {
    id: "turnstile",
    label: "Cloudflare Turnstile",
    blurb: "Turnstile managed challenge, rendered in a Cloudflare iframe.",
    icon: Waves,
    configuredEnvVars: ["NEXT_PUBLIC_TURNSTILE_SITEKEY"],
    configured: TURNSTILE_CONFIGURED,
  },
  {
    id: "aws",
    label: "AWS WAF CAPTCHA",
    blurb: "AWS WAF CAPTCHA widget from the WAF CAPTCHA integration SDK.",
    icon: Cpu,
    configuredEnvVars: ["NEXT_PUBLIC_AWS_WAF_CAPTCHA_URL", "NEXT_PUBLIC_AWS_WAF_CAPTCHA_API_KEY"],
    configured: AWS_WAF_CAPTCHA_CONFIGURED,
  },
  {
    id: "geetest",
    label: "GeeTest v4 slider",
    blurb: "GeeTest v4 slide puzzle, rendered by static.geetest.com.",
    icon: Puzzle,
    configuredEnvVars: ["NEXT_PUBLIC_GEETEST_CAPTCHA_ID"],
    configured: GEETEST_EFFECTIVE_CAPTCHA_ID.length > 0,
    demoKey: GEETEST_CAPTCHA_ID.length === 0,
  },
  {
    id: "geetest-v3",
    label: "GeeTest v3 slider",
    blurb: "Legacy GeeTest v3 slide puzzle, registered server-side by gt.js.",
    icon: Move,
    configuredEnvVars: ["NEXT_PUBLIC_GEETEST_V3_GT"],
    configured: true,
    demoKey: GEETEST_V3_GT.length === 0,
  },
  {
    id: "funcaptcha",
    label: "Arkose FunCAPTCHA",
    blurb: "Arkose Labs enforcement frame. Public keys are domain-locked.",
    icon: MousePointerClick,
    configuredEnvVars: ["NEXT_PUBLIC_ARKOSE_PUBLIC_KEY"],
    configured: ARKOSE_CONFIGURED,
    demoKey: !ARKOSE_KEY_CONFIGURED,
  },
  {
    id: "text",
    label: "Text-based CAPTCHA",
    blurb: "Locally rendered, HMAC-signed text challenge — verified server-side.",
    icon: FileText,
    configuredEnvVars: [],
    configured: true,
  },
  {
    id: "kbs",
    label: "Image / Tile CAPTCHA",
    blurb: "Local KB-S tile challenge backed by the project dataset.",
    icon: Image,
    configuredEnvVars: [],
    configured: true,
  },
];

/** Number of demos that can run against a real provider right now. */
export const CONFIGURED_DEMO_COUNT = DEMO_ENTRIES.filter((e) => e.configured).length;
