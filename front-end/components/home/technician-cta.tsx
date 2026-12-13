import { CheckCircle2, ArrowRight, Wrench } from "lucide-react";
import Link from "next/link";

export function TechnicianCTA() {
  return (
    <section id="technician" className="relative z-10 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-slate-200/90 bg-linear-to-br from-slate-900 via-blue-950 to-slate-900 px-6 py-12 text-white shadow-2xl shadow-blue-950/20 sm:p-16 dark:border-slate-800 dark:from-[#0b1329] dark:via-[#0d1c3d] dark:to-[#070d1c]">
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-blue-600/25 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Wrench className="h-3.5 w-3.5" /> For Skilled Professionals
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Earn Money on Your Own Terms
              </h2>
              <p className="mt-4 max-w-xl text-base text-slate-300">
                Join hundreds of skilled technicians growing their business on
                NearFix with instant nearby job matches and transparent earnings.
              </p>

              <ul className="mt-6 grid grid-cols-1 gap-3 text-sm text-slate-200 sm:grid-cols-3">
                {[
                  "Flexible working shifts",
                  "Direct tracked payouts",
                  "Live nearby task feed",
                ].map((perk) => (
                  <li key={perk} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-blue-500 to-cyan-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:opacity-95"
              >
                Register as Technician <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/tasks"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/15"
              >
                Browse Open Tasks
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
