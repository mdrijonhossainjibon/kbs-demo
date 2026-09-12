"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DollarSign, Coins, Users, Target } from "lucide-react";

function CountUp({ to, suffix }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const dur = 1800;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return (
    <>
      {v.toLocaleString()}
      {suffix}
    </>
  );
}

const stats = [
  { icon: Target, label: "Tasks solved", to: 184000000, color: "text-brand bg-brand/10" },
  { icon: Users, label: "Active workers", to: 254000, color: "text-violet-500 bg-violet-500/10" },
  { icon: DollarSign, label: "Payouts sent", to: 4120000, prefix: "$", color: "text-success bg-success/10" },
  { icon: Coins, label: "Cycles running", to: 97, suffix: "%", color: "text-warning bg-warning/10" },
];

export function Stats() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className="rounded-3xl border border-line bg-surface p-5 text-center shadow-sm transition-shadow duration-300 hover:shadow-card sm:p-6"
          >
            <span className={`mx-auto grid size-11 place-items-center rounded-2xl ${s.color}`}>
              <s.icon className="size-5" />
            </span>
            <p className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {s.prefix}
              <CountUp to={s.to} suffix={s.suffix} />
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-ink-3 sm:text-sm">
              {s.label}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}