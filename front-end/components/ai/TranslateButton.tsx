"use client";

import { useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import {
  TargetTranslationLanguage,
  translateBilingualText,
} from "@/service/ai";
import { detectBilingualLanguageClient } from "@/lib/bilingualSearch";

interface TranslateButtonProps {
  text: string;
  context?: "review" | "note" | "bio" | "service" | "task" | "general";
  className?: string;
}

export default function TranslateButton({
  text,
  context = "general",
  className = "",
}: TranslateButtonProps) {
  const [loading, setLoading] = useState(false);
  const [showTranslated, setShowTranslated] = useState(false);
  const [translated, setTranslated] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState<TargetTranslationLanguage>(
    () =>
      detectBilingualLanguageClient(text) === "en" ? "bn" : "en",
  );
  const [error, setError] = useState<string | null>(null);

  if (!text?.trim()) return null;

  const isSourceEnglish = detectBilingualLanguageClient(text) === "en";
  const defaultTarget: TargetTranslationLanguage = isSourceEnglish ? "bn" : "en";
  const label = showTranslated
    ? "Show Original"
    : defaultTarget === "bn"
      ? "Translate to বাংলা"
      : "Translate to English";

  const handleToggle = async (desiredTarget?: TargetTranslationLanguage) => {
    const nextTarget = desiredTarget || defaultTarget;

    if (showTranslated && !desiredTarget) {
      setShowTranslated(false);
      return;
    }

    if (translated && targetLang === nextTarget) {
      setShowTranslated(true);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await translateBilingualText({
        text,
        targetLanguage: nextTarget,
        context,
      });
      if (res?.success && res?.data?.data?.translatedText) {
        setTranslated(res.data.data.translatedText);
        setTargetLang(nextTarget);
        setShowTranslated(true);
      } else {
        setError(res?.message || "Translation unavailable right now.");
      }
    } catch {
      setError("Translation unavailable right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleToggle()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          {loading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Languages className="h-3 w-3 text-blue-600 dark:text-blue-400" />
          )}
          {label}
        </button>
        {showTranslated && (
          <button
            type="button"
            onClick={() =>
              handleToggle(targetLang === "bn" ? "en" : "bn")
            }
            disabled={loading}
            className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer dark:text-blue-400"
          >
            {targetLang === "bn" ? "Switch to English" : "Switch to বাংলা"}
          </button>
        )}
      </div>

      {showTranslated && translated && (
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs text-slate-700 leading-relaxed dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-200">
          <span className="mr-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {targetLang === "bn" ? "বাংলা:" : "EN:"}
          </span>
          {translated}
        </div>
      )}

      {error && (
        <p className="text-[11px] text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}
