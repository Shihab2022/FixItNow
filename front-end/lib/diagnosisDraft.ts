export const DIAGNOSIS_DRAFT_KEY = "fixitnow_ai_job_draft";

export interface DiagnosisJobDraft {
  title: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  budget: string;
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
