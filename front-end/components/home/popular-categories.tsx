/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import {
  Zap,
  Droplet,
  Sparkles,
  Paintbrush,
  Wind,
  Hammer,
  Tv,
  Bug,
  ArrowUpRight,
} from "lucide-react";
import { FaArrowRight } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useCallback } from "react";
import { CATEGORY_ICONS } from "@/mock/categoryIconsData";
import { getAllCategories } from "@/service/publicApi";
import Link from "next/link";

const DEFAULT_CATEGORIES: Array<{
  id: string;
  title: string;
  count: string;
  icon: any;
  techniciansCount?: number;
}> = [
  { id: "1", title: "Electrical", count: "120+ Techs", icon: Zap },
  { id: "2", title: "Plumbing", count: "95+ Techs", icon: Droplet },
  { id: "3", title: "Cleaning", count: "210+ Techs", icon: Sparkles },
  { id: "4", title: "Painting", count: "80+ Techs", icon: Paintbrush },
  { id: "5", title: "AC Repair", count: "110+ Techs", icon: Wind },
  { id: "6", title: "Carpentry", count: "65+ Techs", icon: Hammer },
  { id: "7", title: "Appliance Repair", count: "75+ Techs", icon: Tv },
  { id: "8", title: "Pest Control", count: "45+ Techs", icon: Bug },
];

export function PopularCategories() {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await getAllCategories();
      if (res?.data?.data) {
        const catData = res.data.data.map((cat: any, idx: number) => ({
          id: cat._id || cat.id,
          title: cat.name,
          count: `${((idx + 2) * 17) % 85 + 15}+ Techs`,
          techniciansCount: cat.techniciansCount,
          icon: CATEGORY_ICONS[cat.name] || Droplet,
        }));
        setCategories(catData);
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return (
    <section className="relative z-10 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
              Service Categories
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Popular Categories
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Explore specialized technicians across every household trade.
            </p>
          </div>
          <Link
            href="/category"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-blue-300 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-cyan-500/40 dark:hover:text-cyan-400"
          >
            All Categories <FaArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Categories Grid */}
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:gap-5">
          <AnimatePresence>
            {[...categories]
              .sort((a, b) => b.count.localeCompare(a.count))
              .slice(0, 8)
              .map((cat, index) => {
                const IconComponent = cat.icon;
                return (
                  <Link
                    href={`/category/${cat.id ?? index}`}
                    key={`${cat.title + index}-link`}
                    className="block"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ y: -5 }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 22,
                      }}
                      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-xs backdrop-blur-md transition-all hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/10 dark:border-slate-800/90 dark:bg-slate-900/75 dark:hover:border-cyan-500/50 dark:hover:shadow-cyan-950/40"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-linear-to-br group-hover:from-blue-600 group-hover:to-cyan-500 group-hover:text-white dark:bg-slate-800 dark:text-cyan-400">
                          <IconComponent className="h-6 w-6" />
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600 dark:text-slate-600 dark:group-hover:text-cyan-400" />
                      </div>

                      <div className="mt-5">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {cat.title}
                        </h3>
                        <span className="mt-1 inline-block text-xs font-medium text-slate-500 dark:text-slate-400">
                          {cat.techniciansCount != null
                            ? `${cat.techniciansCount} Techs`
                            : cat.count}
                        </span>
                      </div>
                    </motion.div>
                  </Link>
                );
              })}
          </AnimatePresence>
        </div>

        {categories.length > 8 && (
          <div className="mt-10 text-center">
            <Link href="/category">
              <button
                disabled={isLoading}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-cyan-500/30 dark:bg-cyan-950/50 dark:text-cyan-300 dark:hover:bg-cyan-900/50"
              >
                Show All Categories ({categories.length})
                <FaArrowRight className="h-3.5 w-3.5" />
              </button>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
