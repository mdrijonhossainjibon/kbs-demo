"use client";

import { useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { DashboardShell, type DashSection } from "@/components/dashboard/dashboard-shell";
import { Overview } from "@/components/dashboard/overview";
import { Tasks } from "@/components/dashboard/tasks";
import { Wallet } from "@/components/dashboard/wallet";
import { Referrals } from "@/components/dashboard/referrals";
import { Settings } from "@/components/dashboard/settings";

export function DashboardClient() {
  return (
    <Suspense fallback={<DashFallback />}>
      <DashboardInner />
    </Suspense>
  );
}

function DashFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <div className="space-y-4 text-center">
        <div className="mx-auto size-10 animate-spin rounded-full border-[3px] border-brand border-t-transparent" />
        <p className="text-sm font-semibold text-ink-2">Loading your dashboard…</p>
      </div>
    </div>
  );
}

function DashboardInner() {
  const search = useSearchParams();
  const user = search.get("user") || "Riya Demo";
  const [active, setActive] = useState<DashSection>("overview");

  const view = useMemo(() => {
    switch (active) {
      case "tasks":
        return <Tasks />;
      case "wallet":
        return <Wallet />;
      case "referrals":
        return <Referrals />;
      case "settings":
        return <Settings />;
      default:
        return <Overview onNavigate={(s) => setActive(s as DashSection)} />;
    }
  }, [active]);

  return (
    <DashboardShell
      active={active}
      onNavigate={(s) => {
        setActive(s);
        window.scrollTo({ top: 0 });
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          {view}
        </motion.div>
      </AnimatePresence>
    </DashboardShell>
  );
}
