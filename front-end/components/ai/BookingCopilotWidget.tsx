"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileText,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  User,
  Wrench,
  X,
} from "lucide-react";
import {
  chatWithCopilot,
  CopilotServiceCard,
  CopilotSourceRef,
  CopilotTechnicianCard,
} from "@/service/ai";
import TranslateButton from "@/components/ai/TranslateButton";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  services?: CopilotServiceCard[];
  technicians?: CopilotTechnicianCard[];
  sources?: CopilotSourceRef[];
  toolsUsed?: string[];
  isError?: boolean;
}

const ALLOWED_ROUTES = new Set(["/", "/services", "/map"]);
const STORAGE_KEY = "nearfix-copilot-messages-v1";

const STARTER_PROMPTS = [
  "AC thanda hocche na, Dhanmondi te technician lagbe",
  "I need an electrician in Mirpur tomorrow after 4 PM under 1500 BDT",
  "How does auto-cancellation or refund work?",
  "Find nearby AC repair technicians available right now",
];

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm your **NearFix Bilingual Booking & Support Copilot**. Write in **English, বাংলা, or Banglish** (e.g., *\"AC thanda hocche na, Dhanmondi te technician lagbe\"*) to find live services, nearby technicians, and free time slots, or ask about cancellations and refunds.",
};

const TOOL_LABELS: Record<string, string> = {
  list_categories: "Categories",
  search_services_and_availability: "Live Services & Slots",
  search_nearby_technicians: "Nearby Map Technicians",
  get_technician_free_slots: "Free Time Slots",
  search_support_and_policy_docs: "Terms & FAQ Docs",
};

/** Renders lightweight inline bold (**text**) and bullet lines safely without innerHTML. */
function FormattedReply({ text }: { text: string }) {
  const lines = text.split("\n");

  const renderInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <code
            key={idx}
            className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px] font-mono dark:bg-slate-700/70"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        const isBullet = /^[-*•]\s+/.test(trimmed);
        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span>{renderInline(trimmed.replace(/^[-*•]\s+/, ""))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

export default function BookingCopilotWidget() {
  const pathname = usePathname();
  const isVisibleOnRoute = ALLOWED_ROUTES.has(pathname || "");

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    latitude?: number;
    longitude?: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgCounterRef = useRef(1);

  // Restore conversation across /, /services, /map navigation
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
          }
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
        inputRef.current?.focus();
      }, 60);
    }
  }, [isOpen, messages, isLoading]);

  const launcherOffsetClass = useMemo(() => {
    // Keep clear of MapLibre's bottom-right NavigationControl & marker popups on /map
    return pathname === "/map"
      ? "bottom-28 right-4 sm:right-5"
      : "bottom-5 right-4 sm:right-5";
  }, [pathname]);

  if (!isVisibleOnRoute) return null;

  const handleUseMyLocation = () => {
    if (!navigator?.geolocation || locating) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${msgCounterRef.current++}`,
      role: "user",
      content: trimmed,
    };

    const historyForApi = messages
      .filter((m) => m.id !== "welcome" && !m.isError)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput("");
    setIsLoading(true);

    const res = await chatWithCopilot({
      message: trimmed,
      history: historyForApi,
      currentRoute: pathname || "/",
      userLocation: userLocation || undefined,
    });

    setIsLoading(false);

    if (!res.success || !res.data?.data) {
      const rawMsg = res.message || "";
      const friendlyError =
        rawMsg.includes("404") || rawMsg.includes("no longer available")
          ? "NearFix AI Copilot is temporarily unavailable due to an AI model update. Please try again shortly or browse Services and Live Map directly."
          : rawMsg ||
            "Sorry, I couldn't reach the NearFix Copilot right now. Please try again in a moment.";

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${msgCounterRef.current++}`,
          role: "assistant",
          isError: true,
          content: friendlyError,
        },
      ]);
      return;
    }

    const payload = res.data.data;
    setMessages((prev) => [
      ...prev,
      {
        id: `bot-${msgCounterRef.current++}`,
        role: "assistant",
        content: payload.reply,
        services: payload.services || [],
        technicians: payload.technicians || [],
        sources: payload.sources || [],
        toolsUsed: payload.toolsUsed || [],
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const showStarterChips = messages.length <= 1 && !isLoading;

  return (
    <div
      className={`fixed z-50 ${launcherOffsetClass} flex flex-col items-end`}
      aria-live="polite"
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="mb-3 flex h-[min(76vh,590px)] w-[min(92vw,420px)] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/20 dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-bold leading-none">
                      NearFix Copilot
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                      Live
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-blue-100">
                    Booking search, free slots &amp; support RAG
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  title={
                    userLocation
                      ? "GPS location attached"
                      : "Attach my GPS location for nearby results"
                  }
                  className={`rounded-xl p-2 text-xs transition cursor-pointer ${
                    userLocation
                      ? "bg-emerald-500/25 text-emerald-100"
                      : "text-blue-100 hover:bg-white/15"
                  }`}
                >
                  {locating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Compass className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="New conversation"
                  className="rounded-xl p-2 text-blue-100 transition hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Copilot chat"
                  className="rounded-xl p-2 text-blue-100 transition hover:bg-white/15 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Message History */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-4 dark:bg-slate-950/60"
            >
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                        isUser
                          ? "rounded-br-md bg-blue-600 text-[13px] text-white"
                          : msg.isError
                            ? "rounded-bl-md border border-rose-200 bg-rose-50 text-[13px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                            : "rounded-bl-md border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
                      }`}
                    >
                      {isUser ? (
                        <p className="leading-relaxed">{msg.content}</p>
                      ) : msg.isError ? (
                        <div className="space-y-2.5">
                          <p className="leading-relaxed font-medium">
                            {msg.content}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            <Link
                              href="/services"
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 transition dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200"
                            >
                              Browse Services
                            </Link>
                            <Link
                              href="/map"
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 transition dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200"
                            >
                              Open Live Map
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <FormattedReply text={msg.content} />
                          {msg.id !== "welcome" && (
                            <TranslateButton
                              text={msg.content}
                              context="general"
                            />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Tool badges */}
                    {!isUser && msg.toolsUsed && msg.toolsUsed.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1 px-1">
                        {msg.toolsUsed.map((tool) => (
                          <span
                            key={tool}
                            className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          >
                            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500" />
                            {TOOL_LABELS[tool] || tool}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Service Result Cards */}
                    {!isUser && msg.services && msg.services.length > 0 && (
                      <div className="mt-2 w-full space-y-2">
                        {msg.services.map((svc) => {
                          const slotsToShow =
                            svc.matchingSlots.length > 0
                              ? svc.matchingSlots
                              : svc.freeSlots;
                          return (
                            <div
                              key={svc.id}
                              className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                    {svc.category?.name || "Service"}
                                  </span>
                                  <h4 className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">
                                    {svc.title}
                                  </h4>
                                </div>
                                <span className="shrink-0 text-xs font-extrabold text-blue-600 dark:text-blue-400">
                                  ৳{svc.price}
                                </span>
                              </div>

                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <Wrench className="h-3 w-3 text-blue-500" />
                                  {svc.technician.name}
                                </span>
                                {svc.location && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {svc.location}
                                  </span>
                                )}
                              </div>

                              {slotsToShow.length > 0 && (
                                <div className="mt-2 flex flex-wrap items-center gap-1">
                                  <CalendarClock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                  {slotsToShow.slice(0, 3).map((sl, i) => (
                                    <span
                                      key={i}
                                      className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    >
                                      {sl.label}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <div className="mt-2.5 flex items-center gap-2">
                                <Link
                                  href={svc.bookingUrl}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-blue-700"
                                >
                                  Book Service
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                                <Link
                                  href={svc.technicianUrl}
                                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  Profile
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Nearby Technician Cards */}
                    {!isUser &&
                      msg.technicians &&
                      msg.technicians.length > 0 && (
                        <div className="mt-2 w-full space-y-2">
                          {msg.technicians.slice(0, 3).map((tech) => {
                            const slotsToShow =
                              tech.matchingSlots.length > 0
                                ? tech.matchingSlots
                                : tech.freeSlots;
                            return (
                              <div
                                key={tech.id}
                                className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <User className="h-3.5 w-3.5 text-indigo-500" />
                                      <h4 className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                        {tech.name}
                                      </h4>
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                        {tech.rating}
                                      </span>
                                      {tech.distanceKm !== null && (
                                        <span>{tech.distanceKm} km away</span>
                                      )}
                                      {tech.hourlyRate !== null && (
                                        <span>৳{tech.hourlyRate}/hr</span>
                                      )}
                                    </div>
                                  </div>
                                  <Link
                                    href={tech.profileUrl}
                                    className="shrink-0 rounded-xl bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
                                  >
                                    View Profile
                                  </Link>
                                </div>

                                {slotsToShow.length > 0 && (
                                  <div className="mt-2 flex flex-wrap items-center gap-1">
                                    <CalendarClock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                    {slotsToShow.slice(0, 3).map((sl, i) => (
                                      <span
                                        key={i}
                                        className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                      >
                                        {sl.label}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                    {/* RAG Policy Sources */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 px-0.5">
                        {msg.sources.map((src) => (
                          <Link
                            key={src.id}
                            href={src.sourceRoute}
                            className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[10px] font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                          >
                            <FileText className="h-2.5 w-2.5" />
                            {src.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {showStarterChips && (
                <div className="space-y-1.5 pt-1">
                  <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Try asking
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-700 cursor-pointer"
                      >
                        “{prompt}”
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isLoading && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-500 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                    Checking live services, slots &amp; NearFix docs...
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              {userLocation && (
                <div className="mb-2 flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <MapPin className="h-3 w-3" />
                    Using your GPS for nearby matching
                  </span>
                  <button
                    type="button"
                    onClick={() => setUserLocation(null)}
                    className="text-[10px] underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask in English, বাংলা, or Banglish..."
                  maxLength={1500}
                  disabled={isLoading}
                  className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? "Minimize NearFix Copilot" : "Open NearFix Copilot"}
        className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-blue-600/30 ring-4 ring-white/80 transition hover:scale-[1.03] hover:shadow-2xl dark:ring-slate-900/80 cursor-pointer"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
          {isOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <MessageSquare className="h-4 w-4" />
          )}
          {!isOpen && (
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-blue-600" />
          )}
        </span>
        <span className="hidden sm:inline">
          {isOpen ? "Close Copilot" : "Ask NearFix AI"}
        </span>
        <Sparkles className="h-3.5 w-3.5 text-blue-100 transition group-hover:rotate-12" />
      </button>
    </div>
  );
}
