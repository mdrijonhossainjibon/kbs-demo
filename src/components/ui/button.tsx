"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "success";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-[#3b82f6] to-[#2563eb] text-white shadow-[0_8px_24px_-8px_rgba(37,99,235,0.55)] hover:from-[#4f8ef7] hover:to-[#2563eb] active:scale-[0.98]",
  secondary:
    "bg-soft text-ink hover:bg-line dark:hover:bg-line transition-colors active:scale-[0.98]",
  ghost: "text-ink-2 hover:bg-soft hover:text-ink active:scale-[0.98]",
  outline:
    "border border-line-strong bg-surface text-ink hover:border-brand/50 hover:text-brand active:scale-[0.98]",
  danger:
    "bg-danger/10 text-danger hover:bg-danger/20 ring-1 ring-inset ring-danger/20 active:scale-[0.98]",
  success:
    "bg-gradient-to-b from-[#34d399] to-[#10b981] text-white shadow-[0_8px_24px_-8px_rgba(16,185,129,0.5)] hover:from-[#4adea0] active:scale-[0.98]",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2.5 rounded-xl",
  icon: "size-10 rounded-xl",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "ring-focus inline-flex items-center justify-center font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  ),
);
Button.displayName = "Button";
