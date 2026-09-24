import type { Metadata } from "next";
import { Suspense } from "react";
import { GeetestClient } from "./geetest-client";

export const metadata: Metadata = {
  title: "GeeTest Playground",
  description:
    "Every GeeTest CAPTCHA product in one place: v3 (legacy) float, popup, custom and bind, plus v4 float, popup and bind.",
};

export default function GeetestPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <GeetestClient />
    </Suspense>
  );
}
