"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/cn";

export function Sheet({
  open,
  onClose,
  side = "right",
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  side?: "left" | "right" | "bottom";
  children: React.ReactNode;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const sideClass = {
    left: "inset-y-0 left-0 w-[min(88vw,22rem)]",
    right: "inset-y-0 right-0 w-[min(92vw,24rem)]",
    bottom: "inset-x-0 bottom-0 max-h-[88vh]",
  }[side];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#05070f]/55 backdrop-blur-[2px]"
          />
          <motion.div
            initial={
              side === "bottom"
                ? { y: "100%" }
                : side === "right"
                  ? { x: "100%" }
                  : { x: "-100%" }
            }
            animate={{ x: 0, y: 0 }}
            exit={
              side === "bottom"
                ? { y: "100%" }
                : side === "right"
                  ? { x: "100%" }
                  : { x: "-100%" }
            }
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className={cn(
              "absolute flex flex-col overflow-hidden bg-surface shadow-pop",
              side === "bottom" ? "rounded-t-[var(--radius-2xl)]" : "",
              sideClass,
              className,
            )}
            role="dialog"
            aria-modal="true"
          >
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3.5 top-3.5 z-10 grid size-8 place-items-center rounded-lg text-ink-3 transition hover:bg-soft hover:text-ink"
            >
              <X className="size-4" />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
