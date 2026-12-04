/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardPlus,
  HelpCircle,
  Loader2,
  MapPin,
  ShieldAlert,
  Sparkles,
  Tag,
  UploadCloud,
  Wrench,
  X,
} from "lucide-react";
import { DiagnosisResult, diagnoseProblem, getAiStatus } from "@/service/ai";
import {
  DiagnosisJobDraft,
  saveDiagnosisJobDraft,
} from "@/lib/diagnosisDraft";
import { showToast } from "@/components/toast/toast";
import { toastTypes } from "@/app/constant";

interface SelectedPhoto {
  file: File;
  previewUrl: string;
}

interface SnapDiagnoseProps {
  user?: any;
  /** When used inline inside /dashboard/customer/tasks, fills the task form directly */
  onPostAsJobRequest?: (draft: DiagnosisJobDraft) => void;
  compact?: boolean;
}

const URGENCY_STYLES: Record<
  DiagnosisResult["urgency"],
  { badge: string; box: string; label: string }
> = {
  EMERGENCY: {
    badge: "bg-rose-600 text-white",
    box: "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100",
    label: "Emergency — Immediate Action Required",
  },
  HIGH: {
    badge: "bg-amber-600 text-white",
    box: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100",
    label: "High Priority — Book Soon",
  },
  MEDIUM: {
    badge: "bg-blue-600 text-white",
    box: "border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100",
    label: "Moderate Priority",
  },
  LOW: {
    badge: "bg-emerald-600 text-white",
    box: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100",
    label: "Routine Maintenance",
  },
};

const COMPLEXITY_LABELS: Record<DiagnosisResult["complexity"], string> = {
  SIMPLE: "Simple Fix",
  MODERATE: "Moderate Repair",
  COMPLEX: "Complex / Specialist",
};

const QUICK_EXAMPLES = [
  "Kitchen sink pipe is leaking underneath the cabinet",
  "Split AC showing E4 error code and blowing warm air",
  "Wall power outlet sparked when plugging in iron",
  "Vertical crack on living room wall near window",
];

/** Compress large camera photos client-side to keep uploads fast and lightweight */
const compressImageForUpload = async (file: File): Promise<File> => {
  if (!file.type.startsWith("image/") || file.size <= 450 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(
            new File([blob], file.name.replace(/\.\w+$/, ".jpg"), {
              type: "image/jpeg",
            }),
          );
        },
        "image/jpeg",
        0.82,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
};

export default function SnapDiagnose({
  user,
  onPostAsJobRequest,
  compact = false,
}: SnapDiagnoseProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(user?.address || "Dhaka, Bangladesh");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    activeProviders: string[];
  } | null>(null);

  useEffect(() => {
    getAiStatus().then((res) => {
      if (res?.data?.success) {
        setAiStatus(res.data.data);
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (incoming.length === 0) {
      showToast(toastTypes.FAILED, "Please select valid image files.");
      return;
    }

    const remaining = 3 - photos.length;
    if (remaining <= 0) {
      showToast(toastTypes.WARNING, "You can upload up to 3 photos.");
      return;
    }

    const toAdd = incoming.slice(0, remaining).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    if (incoming.length > remaining) {
      showToast(
        toastTypes.WARNING,
        "Maximum 3 photos allowed — extra files were skipped.",
      );
    }
    setPhotos((prev) => [...prev, ...toAdd]);
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleDiagnose = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (photos.length === 0 && !description.trim()) {
      showToast(
        toastTypes.FAILED,
        "Upload 1–3 photos or enter a short description of your issue.",
      );
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      for (const photo of photos) {
        const compressed = await compressImageForUpload(photo.file);
        formData.append("images", compressed);
      }
      if (description.trim()) {
        formData.append("description", description.trim());
      }
      if (location.trim()) {
        formData.append("location", location.trim());
      }

      const res = await diagnoseProblem(formData);
      if (res?.data?.success && res?.data?.data) {
        setResult(res.data.data);
        showToast(toastTypes.SUCCESS, "AI diagnosis ready!");
      } else {
        const msg =
          res?.message ||
          res?.data?.message ||
          "Could not complete diagnosis. Please try again.";
        setErrorMsg(msg);
        showToast(toastTypes.FAILED, msg);
      }
    } catch (err: any) {
      const msg = err?.message || "Unexpected error during diagnosis.";
      setErrorMsg(msg);
      showToast(toastTypes.FAILED, msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePostAsJobRequest = () => {
    if (!result) return;
    const draft: DiagnosisJobDraft = {
      title: result.diagnosisTitle,
      description: `${result.detailedSummary}\n\nLikely Root Cause: ${result.likelyRootCause}\nUrgency: ${result.urgency}${
        result.safetyAlerts.length > 0
          ? `\nSafety Note: ${result.safetyAlerts.join("; ")}`
          : ""
      }`,
      categoryId: result.recommendedCategory.id || "",
      categoryName: result.recommendedCategory.name,
      budget: String(result.estimatedPriceBdt.suggestedBudget || ""),
    };

    if (onPostAsJobRequest) {
      onPostAsJobRequest(draft);
      return;
    }

    saveDiagnosisJobDraft(draft);
    if (!user?.id) {
      showToast(
        toastTypes.INFO,
        "Please log in as a customer to post your pre-filled task.",
      );
      router.push("/login?redirect=/dashboard/customer/tasks?from=diagnose");
      return;
    }
    if (user.role !== "CUSTOMER") {
      showToast(
        toastTypes.WARNING,
        "Only Customer accounts can post Job Requests.",
      );
      return;
    }
    router.push("/dashboard/customer/tasks?from=diagnose");
  };

  const urgencyStyle = result ? URGENCY_STYLES[result.urgency] : null;

  return (
    <div className={compact ? "space-y-6" : "space-y-8"}>
      {/* Header Banner */}
      <div className="rounded-2xl border border-blue-200/70 bg-linear-to-br from-blue-50 via-white to-teal-50/70 p-6 shadow-xs dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600/10 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
              <Sparkles className="w-3.5 h-3.5" /> Free Multimodal AI Diagnosis
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Snap &amp; Diagnose Your Home Issue
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Upload 1–3 photos (or describe the problem) to get instant root-cause
              analysis, safety warnings, estimated repair cost in BDT, matching
              FixItNow services, and one-click Job Request creation.
            </p>
          </div>
          {aiStatus && (
            <div className="shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border ${
                  aiStatus.configured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    aiStatus.configured ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {aiStatus.configured
                  ? `Free AI Ready (${aiStatus.activeProviders[0]})`
                  : "AI Key Setup Needed"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleDiagnose}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Photo Upload Dropzone */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
            Upload Problem Photos (1–3 images, optional if description provided)
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesSelected(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center cursor-pointer transition hover:border-blue-500 hover:bg-blue-50/30 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-blue-400"
          >
            <UploadCloud className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-2" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Click to upload or drag &amp; drop up to 3 photos
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              JPG, PNG, WEBP up to 5 MB each (leaking pipes, AC error codes, wiring, cracks)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {photos.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3 max-w-lg">
              {photos.map((photo, idx) => (
                <div
                  key={photo.previewUrl}
                  className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.previewUrl}
                    alt={`Problem photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    className="absolute top-1.5 right-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600 transition"
                    aria-label="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Short Description + Location */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Describe What&apos;s Happening (English, Bangla, or Banglish)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Water is dripping under the kitchen sink whenever the tap runs, or AC displays E4 and stops cooling..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Area / City (For BDT Estimate)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Dhanmondi, Dhaka"
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Helps localize repair cost estimates in Bangladeshi Taka (৳).
            </p>
          </div>
        </div>

        {/* Quick Examples */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Try example:
          </span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setDescription(ex)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {ex}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" /> Diagnosis Failed
            </p>
            <p>{errorMsg}</p>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Analyzing Issue...
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" /> Analyze with AI
              </>
            )}
          </button>
        </div>
      </form>

      {/* AI Diagnosis Result */}
      {result && urgencyStyle && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Safety & Urgency Banner */}
          <div className={`rounded-2xl border p-5 space-y-3 ${urgencyStyle.box}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase ${urgencyStyle.badge}`}
                >
                  {result.urgency}
                </span>
                <span className="text-sm font-bold">{urgencyStyle.label}</span>
              </div>
              <span className="text-xs opacity-75">
                Model: {result.providerUsed}
              </span>
            </div>

            {result.safetyAlerts.length > 0 && (
              <ul className="space-y-1.5 pl-1 text-sm font-medium">
                {result.safetyAlerts.map((alert, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{alert}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Core Diagnosis Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Tag className="w-3.5 h-3.5 text-blue-600" />
                    {result.recommendedCategory.name}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    <Wrench className="w-3.5 h-3.5" />
                    {COMPLEXITY_LABELS[result.complexity]}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {result.diagnosisTitle}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {result.likelyRootCause}
                </p>
              </div>

              {/* BDT Cost Box */}
              <div className="shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 min-w-56 dark:border-emerald-800 dark:bg-emerald-950/40">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Estimated Repair Cost
                </p>
                <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                  ৳{result.estimatedPriceBdt.min.toLocaleString()} – ৳
                  {result.estimatedPriceBdt.max.toLocaleString()}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Suggested Budget: ৳
                  {result.estimatedPriceBdt.suggestedBudget.toLocaleString()}
                </p>
                {result.estimatedPriceBdt.note && (
                  <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    {result.estimatedPriceBdt.note}
                  </p>
                )}
              </div>
            </div>

            {/* DIY Tips & Questions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {result.diyTips.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Safe
                    Preliminary Checks
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {result.diyTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.questionsForTechnician.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-blue-600" /> Questions
                    to Ask the Technician
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {result.questionsForTechnician.map((q, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* One-Click Post as Job Request */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-800 dark:bg-blue-950/40">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Want nearby technicians to apply with quotes?
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Pre-fills title, diagnosis summary, category, and ৳
                  {result.estimatedPriceBdt.suggestedBudget.toLocaleString()}{" "}
                  suggested budget in your Task form.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePostAsJobRequest}
                className="inline-flex items-center justify-center gap-2 shrink-0 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition cursor-pointer"
              >
                <ClipboardPlus className="w-4 h-4" /> Post as Job Request
              </button>
            </div>
          </div>

          {/* Matching Services */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Matching FixItNow Services ({result.matchingServices.length})
              </h4>
              <Link
                href={
                  result.recommendedCategory.id
                    ? `/category/${result.recommendedCategory.id}`
                    : "/Services"
                }
                className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
              >
                Browse all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {result.matchingServices.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                No direct service listings matched this category yet — use{" "}
                <strong className="text-slate-700 dark:text-slate-200">
                  Post as Job Request
                </strong>{" "}
                above so nearby technicians on the map can apply!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {result.matchingServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {svc.category?.name}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          ৳{svc.price.toLocaleString()}
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-900 dark:text-white line-clamp-1">
                        {svc.title}
                      </h5>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {svc.description}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        By{" "}
                        <span className="font-semibold">
                          {svc.technician?.user?.name}
                        </span>{" "}
                        · {svc.location}
                      </p>
                    </div>
                    <Link
                      href={`/booking/${svc.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600 transition dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      Book Service <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
