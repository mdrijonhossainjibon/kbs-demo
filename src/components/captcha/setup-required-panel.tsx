import { AlertTriangle } from "lucide-react";

/**
 * Terminal state shown when NO captcha provider is configured.
 *
 * The scheduler stops here instead of re-serving the image captcha in a loop,
 * so the worker sees exactly why no tasks are arriving and what to add.
 */
export function SetupRequiredPanel({ missing }: { missing: string[] }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-warning/30 bg-surface shadow-card">
      <div className="flex flex-col items-center gap-2 border-b border-line bg-warning/5 px-6 py-6 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-warning/15 text-warning">
          <AlertTriangle className="size-6" />
        </span>
        <p className="text-base font-extrabold text-ink">No captcha provider configured</p>
        <p className="max-w-sm text-xs leading-relaxed text-ink-2">
          Task delivery is paused because every configured challenge is disabled. Add at least one real sitekey to{" "}
          <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">.env.local</code> and restart
          the dev server. Test keys are intentionally disabled — they auto-pass without a real challenge.
        </p>
      </div>
      <ul className="divide-y divide-line">
        {missing.map((envVar) => (
          <li key={envVar} className="flex items-start gap-2 px-4 py-2.5">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
            <code className="min-w-0 break-all font-mono text-[11px] font-semibold text-ink-2">{envVar}</code>
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-4 py-3 text-center text-[10px] text-ink-3">
        Setup guide: <span className="font-semibold text-ink-2">.env.example</span> at the project root.
      </p>
    </div>
  );
}
