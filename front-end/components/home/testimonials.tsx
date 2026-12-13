"use client";

import Image from "next/image";
import { Star, Quote } from "lucide-react";
import { Testimonial } from "@/types";

const TESTIMONIALS: Testimonial[] = [
  {
    id: "1",
    name: "Emily Watson",
    avatarUrl:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop",
    rating: 5,
    comment:
      "The electrician arrived within 45 minutes and fixed our breaker panel seamlessly. Extremely professional and transparent!",
    serviceUsed: "Electrical Repair",
  },
  {
    id: "2",
    name: "Michael Chang",
    avatarUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop",
    rating: 5,
    comment:
      "Upfront pricing and spotless deep cleaning service. Booking from the live map took less than a minute.",
    serviceUsed: "Deep Cleaning",
  },
  {
    id: "3",
    name: "Nadia Rahman",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop",
    rating: 5,
    comment:
      "Used Snap & Diagnose for a leaking AC unit—got an instant estimate and a verified technician at my door the same afternoon.",
    serviceUsed: "AC Maintenance",
  },
];

export function Testimonials() {
  return (
    <section className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
            Customer Stories
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Loved by Homeowners
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Real feedback from completed bookings across the platform.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.id}
              className="relative flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/85 p-7 shadow-xs backdrop-blur-md transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-cyan-500/50"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <Quote className="h-5 w-5 text-slate-200 dark:text-slate-700" />
                </div>
                <p className="mt-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{t.comment}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3.5 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-slate-200 dark:border-slate-700">
                  <Image
                    src={t.avatarUrl}
                    alt={t.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.name}
                  </h4>
                  <span className="text-xs font-medium text-blue-600 dark:text-cyan-400">
                    {t.serviceUsed}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
