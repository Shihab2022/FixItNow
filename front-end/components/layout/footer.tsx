import Link from "next/link";
import {
  FaLinkedin,
  FaSquareInstagram,
  FaTwitter,
  FaFacebook,
} from "react-icons/fa6";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-slate-200/80 bg-white/80 text-slate-700 backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-[#060913]/90 dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-white"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-600/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span>
                Near<span className="text-blue-600 dark:text-cyan-400">Fix</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Your modern home-service marketplace. Connecting verified
              technicians with homeowners seamlessly through AI diagnostics,
              live radar, and protected payments.
            </p>
            <div className="mt-6 flex items-center gap-3 text-slate-500 dark:text-slate-400">
              {[
                { Icon: FaTwitter, label: "Twitter" },
                { Icon: FaFacebook, label: "Facebook" },
                { Icon: FaSquareInstagram, label: "Instagram" },
                { Icon: FaLinkedin, label: "LinkedIn" },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500/40 dark:hover:text-cyan-400"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Company
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/about"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Browse Services
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/diagnose"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  AI Snap &amp; Diagnose
                </Link>
              </li>
              <li>
                <Link
                  href="/technicians"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Find Technicians
                </Link>
              </li>
              <li>
                <Link
                  href="/map"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Nearby Live Map
                </Link>
              </li>
              <li>
                <Link
                  href="/tasks"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Task Marketplace
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Support
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Help Center
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Safety Center
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="transition hover:text-blue-600 dark:hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-8 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} NearFix Inc. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              All systems operational
            </span>
            <ThemeToggle variant="segmented" showLabel />
          </div>
        </div>
      </div>
    </footer>
  );
}
