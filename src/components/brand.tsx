export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={
        "grid size-9 shrink-0 place-items-center rounded-[14px] bg-gradient-to-br from-[#3b82f6] to-[#6d5aed] text-white shadow-[0_8px_20px_-6px_rgba(59,130,246,0.6)] " +
        (className ?? "")
      }
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2}>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <path d="M14.5 20.5 17.5 17.5 20.5 20.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Wordmark({ light }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[19px] font-extrabold tracking-tight">
        <span className={light ? "text-white" : "text-ink"}>Capa</span>
        <span className="text-brand">task</span>
      </span>
    </span>
  );
}
