"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { FAQItem } from "@/types";

const FAQS: FAQItem[] = [
  {
    question: "How does booking a service work?",
    answer:
      "Select your required service, choose an available date and time slot, and confirm in under 60 seconds. You can also drop a task on the live map and let nearby technicians apply.",
  },
  {
    question: "How does payment work?",
    answer:
      "Payments are processed securely through SSLCOMMERZ once a booking is accepted. Every transaction generates a downloadable PDF receipt and invoice.",
  },
  {
    question: "Can I cancel or reschedule my booking?",
    answer:
      "Yes, free cancellations are available up to 2 hours before your scheduled appointment time directly from your customer dashboard.",
  },
  {
    question: "How are technicians verified?",
    answer:
      "Every professional undergoes identity verification, skill review, and admin approval before appearing in public listings or on the live map.",
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="relative z-10 py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-cyan-400">
            Quick Answers
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Everything you need to know about booking and payments on NearFix.
          </p>
        </div>

        <div className="mt-10 space-y-3.5">
          {FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.question}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 shadow-xs backdrop-blur-md transition-colors dark:border-slate-800/90 dark:bg-slate-900/75"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left font-semibold text-slate-900 transition hover:bg-slate-50/80 dark:text-white dark:hover:bg-slate-800/50"
                >
                  <span className="text-sm sm:text-base">{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 dark:text-slate-400 ${
                      isOpen ? "rotate-180 text-blue-600 dark:text-cyan-400" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
