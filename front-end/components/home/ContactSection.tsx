/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiMail, FiPhone, FiSend, FiCheckCircle } from "react-icons/fi";
import { showToast } from "@/components/toast/toast";
import { toastTypes } from "@/app/constant";
import { sendMessage } from "@/service/contact";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  subject: z.string().min(3, "Subject is required"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

type ContactFormData = z.infer<typeof contactSchema>;

export default function ContactSection() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data: ContactFormData) => {
    try {
      const res = await sendMessage(data);
      if (res?.data?.success || res?.success) {
        setSubmitted(true);
        reset();
        setTimeout(() => setSubmitted(false), 6000);
      } else {
        showToast(
          toastTypes.FAILED,
          res?.message || "Failed to send your message. Please try again.",
        );
      }
    } catch (err: any) {
      showToast(
        toastTypes.FAILED,
        err?.message || "Something went wrong. Please try again later.",
      );
    }
  };

  return (
    <section id="contact" className="relative z-10 overflow-hidden py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto mb-14 max-w-2xl space-y-3 text-center">
          <span className="inline-block rounded-full border border-blue-200/80 bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:border-cyan-500/25 dark:bg-cyan-950/60 dark:text-cyan-300">
            Get In Touch
          </span>
          <h2 className="text-3xl font-black text-slate-900 sm:text-4xl dark:text-white">
            Have Questions? We&apos;re Here to Help
          </h2>
          <p className="text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Whether you need help booking a pro, tracking an existing order, or
            joining as a service provider, our team is standing by.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
          {/* Left Info Cards */}
          <div className="space-y-4">
            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-xs backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/75">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-lg text-blue-600 dark:bg-blue-950/70 dark:text-cyan-400">
                <FiMail />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Email Support
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reach our response team anytime.
              </p>
              <a
                href="mailto:support@nearfix.com"
                className="block text-xs font-bold text-blue-600 hover:underline dark:text-cyan-400"
              >
                support@nearfix.com
              </a>
            </div>

            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/85 p-6 shadow-xs backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/75">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-lg text-teal-600 dark:bg-teal-950/70 dark:text-teal-400">
                <FiPhone />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Phone Hotline
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mon–Fri from 8:00 AM to 8:00 PM.
              </p>
              <a
                href="tel:+18005556327"
                className="block text-xs font-bold text-teal-600 hover:underline dark:text-teal-400"
              >
                +1 (800) 555-NEAR
              </a>
            </div>
          </div>

          {/* Right Interactive Form */}
          <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/90 p-8 shadow-xl shadow-slate-200/40 backdrop-blur-xl lg:col-span-2 dark:border-slate-800/90 dark:bg-slate-900/80 dark:shadow-none">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Send us a Direct Message
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Fill out the form below and we will respond within 24 hours.
              </p>
            </div>

            {submitted && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <FiCheckCircle className="shrink-0 text-lg text-emerald-600 dark:text-emerald-400" />
                Thank you! Your message has been sent successfully.
              </motion.div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                    Your Name
                  </label>
                  <input
                    {...register("name")}
                    type="text"
                    placeholder="John Doe"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-900 transition-all placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800"
                  />
                  {errors.name && (
                    <p className="mt-1 text-[11px] text-rose-500">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <input
                    {...register("email")}
                    type="email"
                    placeholder="john@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-900 transition-all placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800"
                  />
                  {errors.email && (
                    <p className="mt-1 text-[11px] text-rose-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                  Subject
                </label>
                <input
                  {...register("subject")}
                  type="text"
                  placeholder="Inquiry about Plumbing Services"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-900 transition-all placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800"
                />
                {errors.subject && (
                  <p className="mt-1 text-[11px] text-rose-500">
                    {errors.subject.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                  Message
                </label>
                <textarea
                  {...register("message")}
                  rows={4}
                  placeholder="How can we help you today?"
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs font-medium text-slate-900 transition-all placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800"
                />
                {errors.message && (
                  <p className="mt-1 text-[11px] text-rose-500">
                    {errors.message.message}
                  </p>
                )}
              </div>

              <AnimatePresence>
                {submitted ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex flex-col items-center justify-center gap-3 py-6 text-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/60">
                      <FiCheckCircle className="h-7 w-7 text-emerald-500 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        Message Sent!
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Your message has been received. Our team will get back
                        to you shortly.
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-cyan-500 px-8 py-3.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:opacity-95 active:scale-95 disabled:opacity-50 sm:w-auto"
                  >
                    <FiSend />
                    {isSubmitting ? "Sending Message..." : "Send Message"}
                  </button>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
