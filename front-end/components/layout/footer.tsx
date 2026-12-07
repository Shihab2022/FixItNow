import Link from "next/link";
import {
  FaLinkedin,
  FaSquareInstagram,
  FaTwitter,
  FaFacebook,
} from "react-icons/fa6";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-slate-200/80 bg-slate-100/70 text-slate-700 transition-colors dark:border-slate-800/80 dark:bg-slate-950/80 dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span>
                Near<span className="text-blue-600 dark:text-blue-400">Fix</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm text-slate-600 dark:text-slate-400">
              Your trusted home service marketplace. Connecting verified
              professionals with homeowners in minutes.
            </p>
            <div className="mt-6 flex gap-4 text-slate-500 dark:text-slate-400">
              <a
                href="#"
                className="transition hover:text-blue-600 dark:hover:text-white"
                aria-label="Twitter"
              >
                <FaTwitter className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="transition hover:text-blue-600 dark:hover:text-white"
                aria-label="Facebook"
              >
                <FaFacebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="transition hover:text-blue-600 dark:hover:text-white"
                aria-label="Instagram"
              >
                <FaSquareInstagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="transition hover:text-blue-600 dark:hover:text-white"
                aria-label="LinkedIn"
              >
                <FaLinkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">
              Company
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/about"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Browse Services
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">
              Top Services
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/services"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  All Services
                </Link>
              </li>
              <li>
                <Link
                  href="/technicians"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Find Technicians
                </Link>
              </li>
              <li>
                <Link
                  href="/map"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Nearby Map
                </Link>
              </li>
              <li>
                <Link
                  href="/tasks"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Task Marketplace
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 dark:text-white">
              Support
            </h4>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Help Center
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Safety Center
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="transition hover:text-slate-900 dark:hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-200 pt-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          © {new Date().getFullYear()} NearFix Inc. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
