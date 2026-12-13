"use client";

import { motion } from "framer-motion";
import { FiShield, FiClock, FiCheckCircle } from "react-icons/fi";
import Image from "next/image";

const highlights = [
  {
    icon: FiShield,
    title: "Vetted & Insured Pros",
    description:
      "Every technician undergoes rigorous background checks, credential verification, and skills assessments.",
  },
  {
    icon: FiClock,
    title: "Upfront & Fair Pricing",
    description:
      "No hidden fees or surprise hourly markups. You review and approve every quote before work begins.",
  },
  {
    icon: FiCheckCircle,
    title: "NearFix Happiness Guarantee",
    description:
      "If the job isn’t completed to standard, we make it right—100% money-back coverage on eligible bookings.",
  },
];

export default function AboutSection() {
  return (
    <section id="about" className="relative z-10 overflow-hidden py-24">
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <span className="inline-block rounded-full border border-blue-500/20 bg-blue-500/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
              About NearFix Platform
            </span>

            <h2 className="text-3xl font-black leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
              Redefining Home Services with{" "}
              <span className="bg-linear-to-r from-blue-600 to-teal-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-cyan-300">
                Trust &amp; Transparency
              </span>
            </h2>

            <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              NearFix was built to solve the hassle of finding reliable home
              repair professionals. We connect homeowners directly with top-tier
              plumbers, electricians, and technicians—offering transparent
              pricing, instant scheduling, and total peace of mind.
            </p>

            <div className="space-y-3.5 pt-2">
              {highlights.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/70"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 dark:border-slate-700/80 dark:bg-slate-800 dark:text-cyan-400">
                      <Icon className="text-lg" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white/85 p-3 shadow-xl backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-900/75">
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <Image
                  src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=1000"
                  alt="Professional technician servicing equipment"
                  className="h-80 w-full object-cover sm:h-[420px]"
                  height={420}
                  width={1000}
                />
                <div className="absolute inset-0 bg-linear-to-t from-slate-950/60 via-transparent to-transparent" />
              </div>

              <div className="absolute right-6 bottom-6 left-6 flex items-center justify-between rounded-2xl border border-white/15 bg-slate-950/85 p-4 shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="h-2.5 w-2.5 animate-ping rounded-full bg-teal-400" />
                  <span className="text-xs font-bold text-slate-100">
                    Live Platform Status
                  </span>
                </div>
                <span className="rounded-lg border border-teal-500/30 bg-teal-950/70 px-2.5 py-1 font-mono text-xs font-bold text-teal-300">
                  Active in 50+ Cities
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
