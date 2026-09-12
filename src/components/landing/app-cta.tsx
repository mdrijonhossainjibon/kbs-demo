"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Apple, ArrowRight, Play, QrCode, Smartphone } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/fade-in";

export function AppCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <FadeIn>
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-brand via-indigo-600 to-violet-600 p-8 text-white shadow-glow sm:p-14">
          {/* decorative */}
          <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-white/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-10 size-80 rounded-full bg-violet-300/20 blur-3xl" />
          <Smartphone className="pointer-events-none absolute -right-10 top-0 size-40 opacity-10" />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest backdrop-blur">
                <QrCode className="size-3.5" /> Now on mobile
              </span>
              <h2 className="mt-5 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">
                Earn on the go with the Captask app
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-white/85">
                Solve tasks from your pocket with a native app experience — push
                notifications, offline progress, and instant withdrawals.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#"
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-3 font-bold text-slate-900 shadow-lg transition hover:scale-[1.02]"
                >
                  <Apple className="size-5" />
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-70">
                      Download on the
                    </span>
                    <span className="block text-sm">App Store</span>
                  </span>
                </a>
                <a
                  href="#"
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white/15 px-5 py-3 font-bold text-white ring-1 ring-white/30 backdrop-blur transition hover:scale-[1.02] hover:bg-white/25"
                >
                  <Play className="size-5" />
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-75">
                      Get it on
                    </span>
                    <span className="block text-sm">Google Play</span>
                  </span>
                </a>
              </div>
            </div>

            {/* mini QR card */}
            <div className="hidden justify-center lg:flex">
              <div className="rounded-3xl bg-white p-4 shadow-2xl">
                <QrCode className="size-32 text-slate-900" strokeWidth={2} />
                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs font-bold text-slate-700">
                  <motion.span
                    animate={{ opacity: [1, 0.4, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    className="size-1.5 rounded-full bg-success"
                  />
                  Scan to download
                </p>
              </div>
            </div>
          </div>

          {/* sign-in bottom bar */}
          <div className="relative mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/10 px-6 py-4 backdrop-blur sm:flex-row">
            <div className="flex items-center gap-3">
              <Wordmark light />
              <p className="hidden text-sm text-white/80 sm:block">
                Start earning in less than a minute.
              </p>
            </div>
            <Link href="/login" className="w-full sm:w-auto">
              <Button className="w-full gap-2 bg-white text-brand shadow-lg hover:bg-white/95 sm:w-auto">
                Launch dashboard <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}