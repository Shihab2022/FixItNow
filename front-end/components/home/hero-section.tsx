"use client";

import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Star,
  ShieldCheck,
  ArrowRight,
  Camera,
  MapPin,
  Sparkles,
  Zap,
  Wrench,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";

const TRUST_CHIPS = [
  "Verified Technicians",
  "Upfront Pricing",
  "Same-Day Booking",
  "Protected Payments",
];

const QUICK_LINKS = [
  { label: "Electrical", href: "/services" },
  { label: "Plumbing", href: "/services" },
  { label: "AC Repair", href: "/services" },
  { label: "Deep Cleaning", href: "/services" },
];

export function HeroSection() {
  return (
    <section className="relative z-10 overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-blue-700 shadow-xs backdrop-blur-md dark:border-cyan-500/25 dark:bg-slate-900/80 dark:text-cyan-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span>Live in 50+ Cities • Instant Local Matching</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08] dark:text-white">
              Book Trusted Home Service{" "}
              <span className="bg-linear-to-r from-blue-600 via-cyan-500 to-teal-500 bg-clip-text text-transparent dark:from-blue-400 dark:via-cyan-300 dark:to-teal-300">
                Professionals Near You.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Connect with background-checked electricians, plumbers, AC
              specialists, and cleaners nearby. Diagnose issues with AI, track
              pros on the live map, and pay securely.
            </p>

            {/* Modern Action Dock */}
            <div className="mt-8 rounded-3xl border border-slate-200/90 bg-white/85 p-3 shadow-lg shadow-slate-200/40 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/80 dark:shadow-slate-950/60">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <Link
                  href="/services"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:opacity-95"
                >
                  Find Services
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
                <Link
                  href="/diagnose"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/90 px-5 py-3.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/30 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
                >
                  <Camera className="h-4 w-4 shrink-0" />
                  Snap &amp; Diagnose (AI)
                </Link>
                <Link
                  href="/map"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <MapPin className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  Live Map
                </Link>
              </div>

              {/* Popular quick shortcuts */}
              <div className="mt-3 flex flex-wrap items-center gap-2 px-1.5 pb-1 text-xs">
                <span className="font-medium text-slate-400 dark:text-slate-500">
                  Popular:
                </span>
                {QUICK_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="rounded-full border border-slate-200/80 bg-slate-50/90 px-2.5 py-1 font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-cyan-500/40 dark:hover:text-cyan-300"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href="/#technician"
                  className="ml-auto font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                >
                  Become a Pro →
                </Link>
              </div>
            </div>

            {/* Trust Chips */}
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {TRUST_CHIPS.map((feature) => (
                <div
                  key={feature}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-500 dark:text-teal-400" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Modern Bento Visual Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative lg:col-span-6"
          >
            <div className="relative mx-auto max-w-xl">
              {/* Main framed image card */}
              <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white/70 p-3 shadow-2xl shadow-slate-300/40 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/70 dark:shadow-black/60">
                <div className="relative h-[380px] w-full overflow-hidden rounded-[1.45rem] sm:h-[440px]">
                  <Image
                    src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=900&auto=format&fit=crop"
                    alt="Verified NearFix technician servicing home equipment"
                    fill
                    className="object-cover object-center"
                    priority
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-slate-950/70 via-slate-950/15 to-transparent" />

                  {/* Bottom overlay inside hero frame */}
                  <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/75 p-3.5 text-white backdrop-blur-md">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
                        <Zap className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">
                          Smart Dispatch Active
                        </p>
                        <p className="text-[11px] text-slate-300">
                          Avg. arrival under 45 mins
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/tasks"
                      className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
                    >
                      Post a Task
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Floating Card 1: Top-rated Technician */}
              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 4.2,
                  ease: "easeInOut",
                }}
                className="absolute -top-5 left-2 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-xl sm:-left-6 dark:border-slate-700/80 dark:bg-slate-900/95"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-blue-100 dark:border-cyan-500/40">
                    <Image
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop"
                      alt="Sarah M. Master Electrician"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white">
                      Sarah M.
                      <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Master Electrician
                    </p>
                    <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> 4.9 (184
                      jobs)
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Floating Card 2: AI + Availability Chip */}
              <motion.div
                animate={{ y: [0, 7, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 4.8,
                  ease: "easeInOut",
                }}
                className="absolute -bottom-5 right-2 rounded-2xl border border-slate-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-xl sm:-right-5 dark:border-slate-700/80 dark:bg-slate-900/95"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      30+ Pros Online Now
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3 text-blue-500 dark:text-cyan-400" />
                      Instant AI quote ready
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Subtle floating tool badge on right edge */}
              <div className="pointer-events-none absolute top-1/2 -right-4 hidden -translate-y-1/2 rounded-2xl border border-slate-200/80 bg-white/90 p-2.5 shadow-lg backdrop-blur-md xl:flex dark:border-slate-700/80 dark:bg-slate-900/90">
                <Wrench className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
