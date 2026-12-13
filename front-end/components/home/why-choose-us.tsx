"use client";

import {
  ShieldCheck,
  UserCheck,
  DollarSign,
  Zap,
  Lock,
  Star,
  PhoneCall,
  Award,
} from "lucide-react";
import { motion } from "framer-motion";

const REASONS = [
  {
    icon: ShieldCheck,
    title: "Verified Professionals",
    desc: "All technicians undergo rigorous background and license checks.",
  },
  {
    icon: UserCheck,
    title: "Background Checked",
    desc: "Safety first. Every professional on our platform is identity verified.",
  },
  {
    icon: DollarSign,
    title: "Transparent Pricing",
    desc: "Know the exact cost upfront. No hidden fees or unexpected charges.",
  },
  {
    icon: Zap,
    title: "Fast Booking",
    desc: "Book a technician in under 60 seconds with instant confirmation.",
  },
  {
    icon: Lock,
    title: "Secure Payments",
    desc: "Protected SSLCOMMERZ checkout with instant downloadable PDF receipts.",
  },
  {
    icon: Star,
    title: "Real Reviews",
    desc: "Authentic ratings and feedback from real homeowners in your area.",
  },
  {
    icon: PhoneCall,
    title: "24/7 Support",
    desc: "Our dedicated support team is here to assist you anytime.",
  },
  {
    icon: Award,
    title: "Satisfaction Guarantee",
    desc: "Not happy with the service? We will make it right, guaranteed.",
  },
];

export function WhyChooseUs() {
  return (
    <section className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
            Built For Peace of Mind
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Why Choose NearFix
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            We set the standard for quality, security, and convenience in home
            services.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="group rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-xs backdrop-blur-md transition-all hover:border-blue-300 hover:shadow-lg dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-cyan-500/50"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-linear-to-br group-hover:from-blue-600 group-hover:to-cyan-500 group-hover:text-white dark:bg-slate-800 dark:text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
