import { CheckCircle2, Users, MapPin, Star } from "lucide-react";

const STATS = [
  {
    value: "10,000+",
    label: "Bookings Completed",
    icon: CheckCircle2,
    accent: "text-blue-600 dark:text-cyan-400",
    bg: "bg-blue-50 dark:bg-blue-950/60",
  },
  {
    value: "500+",
    label: "Verified Technicians",
    icon: Users,
    accent: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-50 dark:bg-teal-950/60",
  },
  {
    value: "50+",
    label: "Cities Covered",
    icon: MapPin,
    accent: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-50 dark:bg-indigo-950/60",
  },
  {
    value: "4.9★",
    label: "Average Rating",
    icon: Star,
    accent: "text-amber-500 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/50",
  },
];

export function StatsSection() {
  return (
    <section className="relative z-10 py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 rounded-3xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-xl md:grid-cols-4 md:gap-6 md:p-7 dark:border-slate-800/80 dark:bg-slate-900/75">
          {STATS.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-center sm:gap-4 sm:text-left"
              >
                <div
                  className={`mb-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:mb-0 ${stat.bg} ${stat.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
