"use client";

import Link from "next/link";
import { useState } from "react";
import { Gift, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const [open, setOpen] = useState(false);

  const links = [
    { label: "Features", href: "#features" },
    { label: "Deals", href: "#deals" },
    { label: "Referrals", href: "#referrals" },
    { label: "FAQ", href: "#faq" },
    { label: "Demo", href: "/demo" },
  ];

  return (
    <header className="app-bar sticky top-0 z-50 pt-safe backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="Captask home">
          <Wordmark />
        </Link>

        {/* desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) =>
            l.href.startsWith("/") ? (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 transition hover:bg-soft hover:text-ink"
              >
                {l.label}
              </Link>
            ) : (
              <a
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 transition hover:bg-soft hover:text-ink"
              >
                {l.label}
              </a>
            ),
          )}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden sm:block">
            <Button variant="ghost" size="sm" className="px-3">
              Sign in
            </Button>
          </Link>
          <Link href="/login">
            <Button size="sm" className="hidden px-4 sm:inline-flex">
              Start earning
            </Button>
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={open}
            className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink transition active:scale-95 md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden border-t border-line bg-surface md:hidden"
          >
            <nav className="flex flex-col gap-1 px-4 py-4 pb-safe">
              {links.map((l) =>
                l.href.startsWith("/") ? (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="rounded-xl px-3 py-3 text-sm font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
                  >
                    {l.label}
                  </Link>
                ) : (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="rounded-xl px-3 py-3 text-sm font-semibold text-ink-2 transition hover:bg-soft hover:text-ink"
                  >
                    {l.label}
                  </a>
                ),
              )}
              <Link href="/login" onClick={() => setOpen(false)} className="mt-2">
                <Button className="w-full">
                  <Gift className="size-4" /> Start earning free
                </Button>
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}