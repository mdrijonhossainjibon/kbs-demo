"use client";

import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    root.classList.toggle("dark");
    try {
      localStorage.setItem("captask-theme", root.classList.contains("dark") ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className="relative grid size-9 place-items-center overflow-hidden rounded-xl border border-line bg-surface text-ink-2 transition hover:text-brand"
    >
      <motion.span
        key="sun"
        initial={{ y: 18, opacity: 0, rotate: -60 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="dark:hidden"
      >
        <Sun className="size-[18px]" />
      </motion.span>
      <motion.span
        key="moon"
        initial={{ y: 18, opacity: 0, rotate: 60 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        className="hidden dark:block"
      >
        <Moon className="size-[18px]" />
      </motion.span>
    </button>
  );
}
