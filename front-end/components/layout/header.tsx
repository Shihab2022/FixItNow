/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Menu, X, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ProfileDropdown from "./profileDropdown";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function Header({ user }: { user?: any }) {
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

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
          <Link
            href="/"
            className="text-blue-600 transition hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Home
          </Link>
          <Link
            href="/#services"
            className="transition hover:text-slate-900 dark:hover:text-white"
          >
            Services
          </Link>
          <Link
            href="/#technicians"
            className="transition hover:text-slate-900 dark:hover:text-white"
          >
            Technicians
          </Link>
          <Link
            href="/#about"
            className="transition hover:text-slate-900 dark:hover:text-white"
          >
            About
          </Link>
          <Link
            href="/#contact"
            className="transition hover:text-slate-900 dark:hover:text-white"
          >
            Contact
          </Link>
          <Link
            href="/diagnose"
            className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60"
          >
            AI Diagnose
          </Link>
          {user?.role && (
            <>
              <Link
                href="/map"
                className="transition hover:text-slate-900 dark:hover:text-white"
              >
                Map
              </Link>
              <Link
                href={`/dashboard/${user.role.toLowerCase()}`}
                className="transition hover:text-slate-900 dark:hover:text-white"
              >
                Dashboard
              </Link>
            </>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/services"
            aria-label="Search services"
            className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Search className="h-5 w-5" />
          </Link>
          <ThemeToggle />
          {user?.role ? (
            <ProfileDropdown user={user} />
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions & Toggle */}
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
              <Link href="/" onClick={() => setIsMobileMenuOpen(false)}>
                Home
              </Link>
              <Link href="/#services" onClick={() => setIsMobileMenuOpen(false)}>
                Services
              </Link>
              <Link
                href="/#technicians"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Technicians
              </Link>
              <Link href="/#about" onClick={() => setIsMobileMenuOpen(false)}>
                About
              </Link>
              <Link href="/#contact" onClick={() => setIsMobileMenuOpen(false)}>
                Contact
              </Link>
              <Link
                href="/diagnose"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-blue-600 dark:text-blue-400 font-semibold"
              >
                AI Diagnose
              </Link>
              {user?.role && (
                <>
                  <Link href="/map" onClick={() => setIsMobileMenuOpen(false)}>
                    Map
                  </Link>
                  <Link
                    href={`/dashboard/${user.role.toLowerCase()}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                </>
              )}
              <hr className="my-2 border-slate-100 dark:border-slate-800" />
              {user?.role ? (
                <div className="pt-1">
                  <ProfileDropdown user={user} />
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 text-center font-medium text-slate-800 dark:border-slate-700 dark:text-slate-100"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full rounded-xl bg-blue-600 py-2.5 text-center font-medium text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
