import { cn } from "@/lib/cn";
import { type LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <div className="grid size-14 place-items-center rounded-2xl bg-soft text-ink-3">
        <Icon className="size-7" />
      </div>
      <h4 className="mt-4 text-sm font-bold text-ink">{title}</h4>
      {description && (
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-3">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
