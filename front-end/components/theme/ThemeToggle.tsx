"use client";

import { Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle({
  showLabel = false,
  variant = "icon",
  className = "",
}: {
  showLabel?: boolean;
  variant?: "icon" | "segmented";
  className?: string;
}) {
  const { theme, setTheme, toggleTheme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label="Theme switcher"
        className={`inline-flex items-center rounded-full border border-slate-200/90 bg-slate-100/90 p-1 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 ${className}`}
      >
        <button
          type="button"
          onClick={() => setTheme("light")}
          aria-pressed={!isDark}
          aria-label="Light mode"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all ${
            !isDark
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Sun className="h-3.5 w-3.5 text-amber-500" />
          {showLabel && <span>Light</span>}
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          aria-pressed={isDark}
          aria-label="Dark mode"
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all ${
            isDark
              ? "bg-slate-800 text-white shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Moon className="h-3.5 w-3.5 text-blue-400" />
          {showLabel && <span>Dark</span>}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`group relative inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-2 text-slate-700 shadow-xs backdrop-blur-md transition-all hover:border-blue-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:bg-slate-800 dark:hover:text-white ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="sun"
            initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.18 }}
            className="flex items-center justify-center"
          >
            <Sun className="h-4 w-4 text-amber-400" />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.18 }}
            className="flex items-center justify-center"
          >
            <Moon className="h-4 w-4 text-slate-700" />
          </motion.span>
        )}
      </AnimatePresence>
      {showLabel && (
        <span className="text-xs font-semibold pr-0.5">
          {isDark ? "Light" : "Dark"}
        </span>
      )}
    </button>
  );
}
