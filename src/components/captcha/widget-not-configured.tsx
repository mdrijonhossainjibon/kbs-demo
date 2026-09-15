import { AlertTriangle } from "lucide-react";

/**
 * Shown when a real sitekey (or sitekey pair) is missing for a widget.
 *
 * Shared by the work bench and the /demo gallery so both surfaces explain the
 * same thing: test keys are intentionally disabled, add real keys to enable the
 * provider.
 */
export function WidgetNotConfigured({
  provider,
  envVar,
  secondEnvVar,
}: {
  provider: string;
  envVar: string;
  secondEnvVar?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-6 py-10 text-center">
      <span className="grid size-11 place-items-center rounded-2xl bg-warning/15 text-warning">
        <AlertTriangle className="size-5" />
      </span>
      <p className="text-sm font-bold text-ink">{provider} not configured</p>
      <p className="max-w-xs text-xs leading-relaxed text-ink-2">
        Set <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">{envVar}</code>
        {secondEnvVar ? (
          <>
            {" "}
            and <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">{secondEnvVar}</code>
          </>
        ) : null}{" "}
        in <code className="rounded bg-soft px-1.5 py-0.5 font-mono text-[11px] text-ink">.env.local</code> to enable
        real {provider} challenges. Test keys are intentionally disabled.
      </p>
    </div>
  );
}
