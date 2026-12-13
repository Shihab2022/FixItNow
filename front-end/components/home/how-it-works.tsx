import { Search, UserCheck, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    step: "01",
    icon: Search,
    title: "Search or Snap with AI",
    desc: "Pick a service, drop a task on the live map, or snap a photo for instant AI issue diagnostics.",
  },
  {
    step: "02",
    icon: UserCheck,
    title: "Match & Compare Pros",
    desc: "Compare verified profiles, real customer ratings, working availability, and upfront quotes.",
  },
  {
    step: "03",
    icon: ShieldCheck,
    title: "Book & Pay Securely",
    desc: "Confirm your time slot in seconds and pay safely with digital receipts once the job is done.",
  },
];

export function HowItWorks() {
  return (
    <section className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
            Simple Process
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            How NearFix Works
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            From diagnosis to doorstep completion in three effortless steps.
          </p>
        </div>

        <div className="relative mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Desktop connector line */}
          <div className="pointer-events-none absolute top-14 right-1/6 left-1/6 hidden h-px bg-linear-to-r from-blue-500/20 via-cyan-500/40 to-teal-500/20 md:block" />

          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex flex-col items-center rounded-3xl border border-slate-200/80 bg-white/85 p-7 text-center shadow-xs backdrop-blur-md transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-cyan-500/50"
              >
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-600/25">
                  <Icon className="h-7 w-7" />
                  <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-[10px] font-extrabold text-white dark:border-slate-900 dark:bg-cyan-400 dark:text-slate-950">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
