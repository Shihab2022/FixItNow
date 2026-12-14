"use client";

import { Languages, Loader2, MapPin, Sparkles, Tag, X } from "lucide-react";
import type { BilingualNormalizedQuery } from "@/service/ai";

interface BilingualQueryBannerProps {
  loading?: boolean;
  normalized: BilingualNormalizedQuery | null;
  onApplyCategory?: (categoryName: string, categoryId?: string | null) => void;
  onClear?: () => void;
  className?: string;
}

const LANG_BADGE: Record<string, string> = {
  bn: "বাংলা",
  banglish: "Banglish",
  en: "Smart Query",
};

export default function BilingualQueryBanner({
  loading = false,
  normalized,
  onApplyCategory,
  onClear,
  className = "",
}: BilingualQueryBannerProps) {
  if (!loading && !normalized) return null;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-slate-200 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
            <span className="font-medium text-blue-700 dark:text-blue-300">
              Understanding Bangla / Banglish query...
            </span>
          </>
        ) : normalized ? (
          <>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
              <Languages className="h-3 w-3" />
              {LANG_BADGE[normalized.detectedLanguage] || "Smart Query"}
            </span>
            <span className="font-medium flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-blue-600 shrink-0" />
              Matched:{" "}
              <strong className="text-slate-900 dark:text-white">
                {normalized.englishSummary}
              </strong>
            </span>
            {normalized.extractedLocation && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200">
                <MapPin className="h-3 w-3 text-emerald-600" />
                {normalized.extractedLocation}
              </span>
            )}
            {normalized.recommendedCategory?.name && (
              <button
                type="button"
                onClick={() =>
                  onApplyCategory?.(
                    normalized.recommendedCategory.name!,
                    normalized.recommendedCategory.id,
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200 hover:bg-blue-100 transition cursor-pointer dark:bg-slate-900 dark:border-blue-800 dark:text-blue-300"
              >
                <Tag className="h-3 w-3" />
                {normalized.recommendedCategory.name}
              </button>
            )}
            {normalized.maxPriceBdt && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                ≤ ৳{normalized.maxPriceBdt.toLocaleString()}
              </span>
            )}
          </>
        ) : null}
      </div>

      {onClear && normalized && !loading && (
        <button
          type="button"
          onClick={onClear}
          className="rounded-full p-1 text-slate-400 hover:bg-white hover:text-slate-600 transition cursor-pointer"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
