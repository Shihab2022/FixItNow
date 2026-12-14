import type { DiagnosisResult } from "@/service/ai";

export const DIAGNOSIS_DRAFT_KEY = "nearfix_ai_job_draft";
export const PENDING_DIAGNOSIS_KEY = "nearfix_pending_ai_diagnosis";
const PENDING_DIAGNOSIS_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface DiagnosisJobDraft {
  title: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  budget: string;
}

export interface PendingDiagnosisState {
  result: DiagnosisResult;
  description: string;
  location: string;
  photoPreviews?: string[];
  savedAt: number;
}

export const saveDiagnosisJobDraft = (draft: DiagnosisJobDraft) => {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(DIAGNOSIS_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
};

export const consumeDiagnosisJobDraft = (): DiagnosisJobDraft | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DIAGNOSIS_DRAFT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(DIAGNOSIS_DRAFT_KEY);
    return JSON.parse(raw) as DiagnosisJobDraft;
  } catch {
    return null;
  }
};

export const savePendingDiagnosisState = (
  state: Omit<PendingDiagnosisState, "savedAt">,
) => {
  if (typeof window === "undefined") return;
  const payload: PendingDiagnosisState = {
    ...state,
    savedAt: Date.now(),
  };
  try {
    sessionStorage.setItem(PENDING_DIAGNOSIS_KEY, JSON.stringify(payload));
  } catch {
    // Retry without photo previews if storage quota was exceeded
    try {
      sessionStorage.setItem(
        PENDING_DIAGNOSIS_KEY,
        JSON.stringify({ ...payload, photoPreviews: [] }),
      );
    } catch {
      // Ignore storage errors
    }
  }
};

export const loadPendingDiagnosisState = (): PendingDiagnosisState | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_DIAGNOSIS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingDiagnosisState;
    if (
      !parsed?.result ||
      typeof parsed.savedAt !== "number" ||
      Date.now() - parsed.savedAt > PENDING_DIAGNOSIS_TTL_MS
    ) {
      sessionStorage.removeItem(PENDING_DIAGNOSIS_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const hasPendingDiagnosisState = (): boolean => {
  return loadPendingDiagnosisState() !== null;
};

export const clearPendingDiagnosisState = () => {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(PENDING_DIAGNOSIS_KEY);
  } catch {
    // Ignore storage errors
  }
};
