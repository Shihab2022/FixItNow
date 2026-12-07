"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Menu, X, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ProfileDropdown from "../layout/profileDropdown";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface User {
  id?: string;
  name?: string;
  email?: string;
  role?: "CUSTOMER" | "TECHNICIAN" | "ADMIN" | string;
  avatarUrl?: string;
}

export function DashboardHeader({ user }: { user?: User }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  return (
    <header className="fixed top-0 z-50 w-full border-b border-slate-200/80 bg-slate-50/80 backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span>
            Near<span className="text-blue-600 dark:text-blue-400">Fix</span>
          </span>
        </Link>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/services"
            aria-label="Search services"
            className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Search className="h-5 w-5" />
          </Link>
          <ThemeToggle />
          <ProfileDropdown user={user} />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Navigation Menu"
            className="rounded-xl p-2 text-slate-700 transition hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isMobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-slate-200 bg-white px-6 py-6 dark:border-slate-800 dark:bg-slate-900 md:hidden"
          >
            <nav className="flex flex-col gap-4 text-base font-medium text-slate-700 dark:text-slate-200">
              <hr className="my-2 border-slate-100 dark:border-slate-800" />
              <ProfileDropdown user={user} />
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
