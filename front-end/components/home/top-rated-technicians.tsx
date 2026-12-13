/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Image from "next/image";
import { ShieldCheck, Star, Briefcase, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getAllTechnicians } from "@/service/publicApi";
import Link from "next/link";
import { FaArrowRight } from "react-icons/fa";

export default function TopRatedTechnicians() {
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTopRatedTechnicians = async () => {
    try {
      setLoading(true);
      const response = await getAllTechnicians();
      if (response?.data?.success) {
        setTechnicians(response.data.data.data);
      }
    } catch (err) {
      console.error("Error fetching top-rated technicians:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopRatedTechnicians();
  }, []);

  return (
    <section id="technicians" className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
              Verified Talent
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Top-Rated Technicians
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Vetted local specialists ready to help you today.
            </p>
          </div>
          <Link
            href="/technicians"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-cyan-500/40 dark:hover:text-cyan-400"
          >
            Browse Directory <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading && technicians.length === 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-3xl border border-slate-200/80 bg-white/70 p-6 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-slate-200/70 dark:bg-slate-800" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/2 rounded bg-slate-200/70 dark:bg-slate-800" />
                    <div className="h-3 w-2/3 rounded bg-slate-200/60 dark:bg-slate-800/80" />
                  </div>
                </div>
                <div className="mt-8 h-9 w-full rounded-xl bg-slate-200/70 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {technicians.slice(0, 6).map((tech, i) => {
              const name = tech.user?.name || "Technician";
              const avatarUrl =
                tech.avatarUrl ||
                `https://randomuser.me/api/portraits/men/${i + 10}.jpg`;
              const skills: string[] =
                tech.skills?.length > 0 ? tech.skills : ["General Specialist"];

              return (
                <div
                  key={tech.id}
                  className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-xs backdrop-blur-md transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/10 dark:border-slate-800/90 dark:bg-slate-900/80 dark:hover:border-cyan-500/50 dark:hover:shadow-cyan-950/40"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-blue-100 dark:border-slate-700">
                        <Image
                          src={avatarUrl}
                          alt={name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-lg font-bold text-slate-900 dark:text-white">
                          <span className="truncate">{name}</span>
                          {tech.status && (
                            <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600 dark:text-cyan-400" />
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
                            <Star className="h-3.5 w-3.5 fill-amber-400" />
                            {tech.rating ?? "5.0"}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5" />
                            {tech.completedJobs ?? 0} Jobs
                          </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {skills.slice(0, 3).map((skill, idx) => (
                            <span
                              key={`${skill}-${idx}`}
                              className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-cyan-950/60 dark:text-cyan-300"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-400">
                        Hourly Rate
                      </span>
                      <span className="text-base font-extrabold text-slate-900 dark:text-white">
                        ${tech.hourlyRate ?? 45}
                        <span className="text-xs font-medium text-slate-400">
                          /hr
                        </span>
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/technicians/${tech.id}`}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Profile
                      </Link>
                      <Link
                        href={`/technicians/${tech.id}`}
                        className="rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
                      >
                        Book
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {technicians.length > 6 && (
        <div className="mt-10 text-center">
          <Link
            href="/technicians"
            className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-cyan-500/30 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/50"
          >
            Show All Technicians ({technicians.length})
            <FaArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </section>
  );
}
