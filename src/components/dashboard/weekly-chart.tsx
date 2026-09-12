"use client";

import { motion } from "framer-motion";

export function WeeklyChart({
  data,
  height = 180,
}: {
  data: { day: string; label: string; tasks: number; amount: number }[];
  height?: number;
}) {
  const max = Math.max(...data.map((d) => d.amount)) * 1.15;
  const min = Math.min(...data.map((d) => d.amount)) * 0.7;

  const stepX = 100 / (data.length - 1);
  const toY = (v: number) => 88 - ((v - min) / (max - min)) * 72;
  const points = data.map((d, i) => `${(i * stepX).toFixed(2)},${toY(d.amount).toFixed(2)}`).join(" ");

  const area = `0,100 ${points} 100,100`;

  return (
    <div>
      <div className="relative w-full" style={{ height }}>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="barfill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="barstroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#6d5aed" />
            </linearGradient>
          </defs>
          <polygon points={area} fill="url(#barfill)" />
          <polyline
            points={points}
            fill="none"
            stroke="url(#barstroke)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* overlay hover bars */}
        <div className="absolute inset-0 flex">
          {data.map((d, i) => (
            <div key={d.day} className="group relative flex-1">
              <div className="absolute inset-y-0 w-full rounded-lg transition-colors duration-200 group-hover:bg-brand/5" />
              {/* tooltip */}
              <div className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full scale-90 whitespace-nowrap rounded-xl border border-line bg-surface px-3 py-2 opacity-0 shadow-pop transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
                <p className="text-[11px] font-bold text-ink">
                  ${d.amount.toFixed(2)} <span className="font-semibold text-ink-3">· {d.tasks} tasks</span>
                </p>
                <p className="text-[10px] text-ink-3">{d.label}</p>
              </div>
              <motion.span
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15 + i * 0.06, type: "spring", stiffness: 300, damping: 20 }}
                className="absolute bottom-1 left-1/2 hidden size-1.5 -translate-x-1/2 rounded-full bg-brand opacity-0 ring-4 ring-brand/15 transition-opacity duration-200 group-hover:opacity-100 sm:block"
              />
            </div>
          ))}
        </div>
      </div>

      {/* x labels */}
      <div className="mt-2 flex">
        {data.map((d) => (
          <div key={d.day} className="flex-1 text-center text-[10px] font-semibold text-ink-3">
            {d.day}
          </div>
        ))}
      </div>
    </div>
  );
}
