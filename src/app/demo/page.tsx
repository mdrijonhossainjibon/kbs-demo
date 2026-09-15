import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoClient } from "./demo-client";

export const metadata: Metadata = {
  title: "Captcha Demo",
  description:
    "Try every captcha integration live: AWS WAF CAPTCHA, Cloudflare Turnstile, Google reCAPTCHA, hCaptcha and the local image tile challenge.",
};

export default function DemoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <DemoClient />
    </Suspense>
  );
}
