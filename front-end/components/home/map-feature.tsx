"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  MapPin,
  Radar,
  ClipboardList,
  UserCheck,
  ArrowRight,
  Loader2,
} from "lucide-react";

/**
 * The live map preview is loaded client-side only (it needs WebGL), with a
 * lightweight spinner shown until the tiles are ready.
 */
const MapPreview = dynamic(() => import("./map-preview"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-100 dark:bg-slate-900">
      <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-cyan-400" />
    </div>
  ),
});

const MAP_FEATURES = [
  {
    icon: Radar,
    title: "Nearest-Match Radar",
    desc: "Set a 1–50 km radius and instantly see technicians or open tasks around you, sorted by real distance.",
  },
  {
    icon: UserCheck,
    title: "Availability-Aware",
    desc: "Technicians appear only during their working slots — when their shift ends, they're hidden until back on duty.",
  },
  {
    icon: ClipboardList,
    title: "Post a Task & Get Hired",
    desc: "Customers drop a task on the map, technicians apply, and accepting one creates a booking instantly.",
  },
  {
    icon: MapPin,
    title: "Bangladesh-First Search",
    desc: "Location search is tuned for Bangladesh — find local areas fast, from Dhanmondi to Chattogram.",
  },
];

const HIGHLIGHTS = ["1–50 km radius", "Live availability", "BD-wide coverage"];

export function MapFeature() {
  return (
    <section className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 dark:border-cyan-500/25 dark:bg-cyan-950/60 dark:text-cyan-300">
            <MapPin className="h-3.5 w-3.5" /> Live Service Map
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Everything Happens on the Map
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            NearFix&apos;s interactive map connects customers and technicians
            in real time — search your area, filter by category, and get help
            fast.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Live map preview */}
          <div className="relative h-[380px] overflow-hidden rounded-[2rem] border border-slate-200/90 bg-white p-2 shadow-xl shadow-slate-200/50 sm:h-[460px] lg:col-span-7 dark:border-slate-800/90 dark:bg-slate-900/80 dark:shadow-black/50">
            <div className="relative h-full w-full overflow-hidden rounded-[1.5rem]">
              <MapPreview />
            </div>
          </div>

          {/* Related information */}
          <div className="flex flex-col rounded-[2rem] border border-slate-200/90 bg-white/85 p-7 shadow-sm backdrop-blur-xl sm:p-8 lg:col-span-5 dark:border-slate-800/90 dark:bg-slate-900/80">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                See it in action
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live Preview
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Drag the preview map around, then jump into the full interactive
              radar.
            </p>

            <ul className="mt-6 space-y-4">
              {MAP_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li
                    key={feature.title}
                    className="flex gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-slate-800/40"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {feature.title}
                      </h4>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {feature.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 flex flex-wrap gap-2">
              {HIGHLIGHTS.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {chip}
                </span>
              ))}
            </div>

            <div className="mt-auto grid grid-cols-1 gap-2.5 pt-6 sm:grid-cols-2">
              <Link
                href="/map"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:opacity-95"
              >
                Open Live Map <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/tasks"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700/80"
              >
                Open Tasks
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
