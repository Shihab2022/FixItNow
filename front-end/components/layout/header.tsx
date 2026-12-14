/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ProfileDropdown from "./profileDropdown";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function Header({ user }: { user?: any }) {
  const pathname = usePathname();
  const loginHref =
    pathname === "/diagnose" ? "/login?redirect=/diagnose" : "/login";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-colors duration-300 ${
        scrolled
          ? "border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#060913]/95"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-cyan-500 text-white transition-transform group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span>
            Near<span className="text-blue-600 dark:text-cyan-400">Fix</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 rounded-full border border-slate-200/70 bg-white/60 px-2 py-1 text-sm font-medium text-slate-600 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-300 lg:flex">
          <Link
            href="/"
            className="rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition dark:bg-blue-600"
          >
            Home
          </Link>
          <Link
            href="/#services"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Services
          </Link>
          <Link
            href="/#technicians"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Technicians
          </Link>
          <Link
            href="/map"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Live Map
          </Link>
          <Link
            href="/tasks"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Tasks
          </Link>
          <Link
            href="/#about"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            About
          </Link>
          <Link
            href="/support"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Contact
          </Link>
          <Link
            href="/diagnose"
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-linear-to-r from-blue-500/10 to-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-500/20 transition hover:from-blue-500/20 hover:to-teal-500/20 dark:from-blue-500/20 dark:to-cyan-500/20 dark:text-cyan-300 dark:ring-cyan-400/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Diagnose
          </Link>
          {user?.role && (
            <Link
              href={`/dashboard/${user.role.toLowerCase()}`}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
            >
              Dashboard
            </Link>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/services"
            aria-label="Search services"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-600 transition hover:border-blue-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
          >
            <Search className="h-4 w-4" />
          </Link>

          <ThemeToggle variant="segmented" />

          {user?.role ? (
            <ProfileDropdown user={user} />
          ) : (
            <>
              <Link
                href={loginHref}
                className="rounded-full px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-linear-to-r dark:from-blue-600 dark:to-cyan-500 dark:hover:opacity-95"
              >
                Get Started
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions & Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle variant="icon" />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Navigation Menu"
            className="rounded-xl border border-slate-200/80 bg-white/80 p-2 text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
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
            className="overflow-hidden border-b border-slate-200 bg-white/95 px-6 py-6 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0a1020]/95 lg:hidden"
          >
            <nav className="flex flex-col gap-3.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Appearance
                </span>
                <ThemeToggle variant="segmented" showLabel />
              </div>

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
              <Link href="/map" onClick={() => setIsMobileMenuOpen(false)}>
                Live Map
              </Link>
              <Link href="/tasks" onClick={() => setIsMobileMenuOpen(false)}>
                Tasks
              </Link>
              <Link href="/#about" onClick={() => setIsMobileMenuOpen(false)}>
                About
              </Link>
              <Link href="/support" onClick={() => setIsMobileMenuOpen(false)}>
                Contact
              </Link>
              <Link
                href="/diagnose"
                onClick={() => setIsMobileMenuOpen(false)}
                className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-cyan-400"
              >
                <Sparkles className="h-4 w-4" /> AI Diagnose
              </Link>
              {user?.role && (
                <Link
                  href={`/dashboard/${user.role.toLowerCase()}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-semibold text-blue-600 dark:text-blue-400"
                >
                  Dashboard
                </Link>
              )}
              <hr className="my-1 border-slate-100 dark:border-slate-800" />
              {user?.role ? (
                <div className="pt-1">
                  <ProfileDropdown user={user} />
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href={loginHref}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 text-center font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full rounded-xl bg-blue-600 py-2.5 text-center font-semibold text-white"
                  >
                    Get Started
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
