/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardPlus,
  FileText,
  HelpCircle,
  Loader2,
  LogIn,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tag,
  UploadCloud,
  Wrench,
  X,
} from "lucide-react";
import { DiagnosisResult, diagnoseProblem, getAiStatus } from "@/service/ai";
import {
  clearPendingDiagnosisState,
  DiagnosisJobDraft,
  loadPendingDiagnosisState,
  saveDiagnosisJobDraft,
  savePendingDiagnosisState,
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

/** Small data-URL thumbnail so uploaded photo previews survive a login redirect */
const createThumbnailDataUrl = async (file: File): Promise<string | null> => {
  if (!file.type.startsWith("image/")) return null;
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 360;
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
      URL.revokeObjectURL(url);
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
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
  const [restoredPhotoPreviews, setRestoredPhotoPreviews] = useState<string[]>(
    [],
  );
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

  // Restore saved AI diagnosis state (e.g., after redirecting through /login)
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      const saved = loadPendingDiagnosisState();
      if (!saved) return;
      setResult(saved.result);
      if (saved.description) setDescription(saved.description);
      if (saved.location) setLocation(saved.location);
      if (saved.photoPreviews && saved.photoPreviews.length > 0) {
        setRestoredPhotoPreviews(saved.photoPreviews);
      }
    });
    return () => {
      cancelled = true;
    };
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
    setRestoredPhotoPreviews([]);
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
        const data = res.data.data;
        setResult(data);
        const thumbnails = (
          await Promise.all(photos.map((p) => createThumbnailDataUrl(p.file)))
        ).filter((t): t is string => Boolean(t));
        setRestoredPhotoPreviews(thumbnails);
        savePendingDiagnosisState({
          result: data,
          description: description.trim(),
          location: location.trim(),
          photoPreviews: thumbnails,
        });
        const photoStatus = data.photoDetection?.status;
        if (data.hasDiagnosis === false) {
          showToast(
            toastTypes.WARNING,
            "Photo not detected as a home repair issue.",
          );
        } else if (
          photoStatus === "MISMATCH" ||
          photoStatus === "NOT_DETECTED"
        ) {
          showToast(
            toastTypes.WARNING,
            "Diagnosis based on description — uploaded photo was not detected for this issue.",
          );
        } else {
          showToast(toastTypes.SUCCESS, "AI diagnosis ready!");
        }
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

  const handleResetDiagnosis = () => {
    clearPendingDiagnosisState();
    setResult(null);
    setErrorMsg(null);
    setRestoredPhotoPreviews([]);
  };

  const handleLoginToContinue = () => {
    if (result) {
      savePendingDiagnosisState({
        result,
        description: description.trim(),
        location: location.trim(),
        photoPreviews: restoredPhotoPreviews,
      });
    }
    router.push("/login?redirect=/diagnose");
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
              NearFix services, and one-click Job Request creation.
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
                  ? "Free AI Ready"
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

          {photos.length === 0 && restoredPhotoPreviews.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between max-w-lg">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Analyzed photos (restored)
                </span>
                <button
                  type="button"
                  onClick={() => setRestoredPhotoPreviews([])}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition cursor-pointer"
                >
                  Clear previews
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 max-w-lg">
                {restoredPhotoPreviews.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Analyzed photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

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

      {/* Photo Not Detected (no description provided) */}
      {result && result.hasDiagnosis === false && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 shadow-sm space-y-3 animate-in fade-in duration-300 dark:border-amber-800 dark:bg-amber-950/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-100">
              <CameraOff className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <h3 className="text-base font-bold">
                Photo Not Detected — No Repair Issue Found
              </h3>
            </div>
            <button
              type="button"
              onClick={handleResetDiagnosis}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white/80 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-white transition cursor-pointer dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-100"
            >
              <RotateCcw className="w-3.5 h-3.5" /> New Diagnosis
            </button>
          </div>
          {result.photoDetection?.detectedSubject && (
            <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
              Detected in uploaded photo:{" "}
              <span className="font-normal">
                {result.photoDetection.detectedSubject}
              </span>
            </p>
          )}
          <p className="text-sm text-amber-900 dark:text-amber-100 leading-relaxed">
            {result.photoDetection?.message ||
              result.likelyRootCause ||
              "We could not detect a home repair or maintenance issue in the uploaded photo."}
          </p>
          <p className="text-xs text-amber-800 dark:text-amber-200">
            Tip: Upload a clear close-up photo of the damaged area (e.g., leaking
            pipe, AC error display, broken switch) or write a short description
            above.
          </p>
        </div>
      )}

      {/* AI Diagnosis Result */}
      {result && result.hasDiagnosis !== false && urgencyStyle && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Photo Detection Notice (Mismatch / Not Detected / Verified) */}
          {result.photoDetection &&
            (result.photoDetection.status === "MISMATCH" ||
              result.photoDetection.status === "NOT_DETECTED") && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 space-y-2 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                <div className="flex flex-wrap items-center gap-2">
                  <CameraOff className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                    Photo Not Detected
                  </span>
                  <span className="text-sm font-bold">
                    {result.photoDetection.status === "MISMATCH"
                      ? "Uploaded photo does not match your description"
                      : "No matching repair issue detected in the uploaded photo"}
                  </span>
                </div>
                {result.photoDetection.detectedSubject && (
                  <p className="text-xs font-semibold">
                    Detected in photo:{" "}
                    <span className="font-normal">
                      {result.photoDetection.detectedSubject}
                    </span>
                  </p>
                )}
                <p className="text-sm leading-relaxed">
                  {result.photoDetection.message ||
                    "The uploaded photo was not detected as matching the described issue. The diagnosis below is based on your written description only."}
                </p>
                <p className="text-xs opacity-85">
                  Note: The diagnosis below is generated from your text
                  description. Upload a clear photo of the actual issue if you
                  want visual verification.
                </p>
              </div>
            )}

          {result.photoDetection?.status === "MATCHED" && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="font-semibold">Photo Detected:</span>
                <span>
                  {result.photoDetection.message ||
                    result.photoDetection.detectedSubject}
                </span>
              </div>
            </div>
          )}

          {/* Safety & Urgency Banner */}
          <div className={`rounded-2xl border p-5 space-y-3 ${urgencyStyle.box}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase ${urgencyStyle.badge}`}
                >
                  {result.urgency}
                </span>
                <span className="text-sm font-bold">{urgencyStyle.label}</span>
              </div>
              <button
                type="button"
                onClick={handleResetDiagnosis}
                className="inline-flex items-center gap-1.5 rounded-lg border border-current/20 bg-white/60 px-3 py-1 text-xs font-semibold hover:bg-white/90 transition cursor-pointer dark:bg-slate-900/50 dark:hover:bg-slate-900"
              >
                <RotateCcw className="w-3.5 h-3.5" /> New Diagnosis
              </button>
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
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 border-b border-slate-100 dark:border-slate-800 pb-6">
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Tag className="w-3.5 h-3.5 text-blue-600" />
                    {result.recommendedCategory.name}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                    <Wrench className="w-3.5 h-3.5" />
                    {COMPLEXITY_LABELS[result.complexity]}
                  </span>
                  {result.analyzedImageCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      <Camera className="w-3.5 h-3.5" />
                      {result.analyzedImageCount}{" "}
                      {result.analyzedImageCount === 1 ? "Photo" : "Photos"} Analyzed
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {result.diagnosisTitle}
                </h3>

                <div className="space-y-3 pt-1">
                  <div className="rounded-xl bg-slate-50/80 p-3.5 dark:bg-slate-800/50">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Likely Root Cause
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {result.likelyRootCause}
                    </p>
                  </div>

                  {result.detailedSummary &&
                    result.detailedSummary !== result.likelyRootCause && (
                      <div className="rounded-xl border border-slate-100 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-blue-600" />
                          Technician Scope &amp; Assessment
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {result.detailedSummary}
                        </p>
                      </div>
                    )}
                </div>
              </div>

              {/* BDT Cost Box */}
              <div className="shrink-0 rounded-2xl border border-emerald-200 bg-linear-to-br from-emerald-50 to-teal-50/60 p-5 lg:w-64 dark:border-emerald-800 dark:from-emerald-950/50 dark:to-teal-950/30">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Estimated Repair Cost
                </p>
                <p className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white">
                  ৳{result.estimatedPriceBdt.min.toLocaleString()} – ৳
                  {result.estimatedPriceBdt.max.toLocaleString()}
                </p>
                <div className="mt-2 inline-flex items-center rounded-lg bg-emerald-600/10 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  Suggested Budget: ৳
                  {result.estimatedPriceBdt.suggestedBudget.toLocaleString()}
                </div>
                {result.estimatedPriceBdt.note && (
                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {result.estimatedPriceBdt.note}
                  </p>
                )}
              </div>
            </div>

            {/* DIY Tips & Questions */}
            {(result.diyTips.length > 0 ||
              result.questionsForTechnician.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.diyTips.length > 0 && (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Safe
                      Preliminary Checks
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {result.diyTips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                            {idx + 1}
                          </span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.questionsForTechnician.length > 0 && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-2.5 dark:border-blue-900/50 dark:bg-blue-950/20">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-blue-600" /> Questions
                      to Ask the Technician
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {result.questionsForTechnician.map((q, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                            ?
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Action Bar (Guest Login Preserve OR One-Click Post as Job Request) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-800 dark:bg-blue-950/40">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {user?.id
                    ? "Want nearby technicians to apply with quotes?"
                    : "Ready to book or post this diagnosis?"}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {user?.id
                    ? `Pre-fills title, diagnosis summary, category, and ৳${result.estimatedPriceBdt.suggestedBudget.toLocaleString()} suggested budget in your Task form.`
                    : "Sign in to keep all your AI diagnosis results ready, book a matching service, or post a pre-filled Job Request."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {!user?.id && !onPostAsJobRequest && (
                  <button
                    type="button"
                    onClick={handleLoginToContinue}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 transition cursor-pointer dark:border-blue-700 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-slate-800"
                  >
                    <LogIn className="w-4 h-4" /> Log in &amp; Keep Diagnosis
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePostAsJobRequest}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition cursor-pointer"
                >
                  <ClipboardPlus className="w-4 h-4" /> Post as Job Request
                </button>
              </div>
            </div>
          </div>

          {/* Matching Services */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Matching NearFix Services ({result.matchingServices.length})
              </h4>
              <Link
                href={
                  result.recommendedCategory.id
                    ? `/category/${result.recommendedCategory.id}`
                    : "/services"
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
