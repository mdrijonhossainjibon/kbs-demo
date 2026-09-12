import { cn } from "@/lib/cn";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  iconClass,
  chart,
  loading,
}: {
  label: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  icon?: LucideIcon;
  iconClass?: string;
  chart?: React.ReactNode;
  loading?: boolean;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <Card className="relative overflow-hidden p-5 transition-shadow duration-300 hover:shadow-card">
      {chart && <div className="pointer-events-none absolute inset-x-0 bottom-0 opacity-[0.5]">{chart}</div>}
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-3">{label}</p>
          {Icon && (
            <span
              className={cn(
                "grid size-9 place-items-center rounded-xl bg-soft text-ink-2",
                iconClass,
              )}
            >
              <Icon className="size-[18px]" />
            </span>
          )}
        </div>

        {loading ? (
          <Skeleton className="mt-3 h-8 w-24" />
        ) : (
          <p className="mt-2 text-[26px] font-bold leading-none tracking-tight text-ink">{value}</p>
        )}

        {(delta !== undefined || deltaLabel) && (
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            {delta !== undefined && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-semibold",
                  up ? "text-success" : "text-danger",
                )}
              >
                {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {Math.abs(delta)}%
              </span>
            )}
            {deltaLabel && <span className="text-ink-3">{deltaLabel}</span>}
          </div>
        )}
      </div>
    </Card>
  );
}
