/* eslint-disable @typescript-eslint/no-explicit-any */

export type PhotoDetectionStatus =
  | "NO_PHOTO"
  | "MATCHED"
  | "MISMATCH"
  | "NOT_DETECTED";

export interface PhotoDetectionInfo {
  status: PhotoDetectionStatus;
  detectedSubject: string;
  message: string;
}

export interface DiagnosisResult {
  hasDiagnosis?: boolean;
  photoDetection?: PhotoDetectionInfo;
  diagnosisTitle: string;
  likelyRootCause: string;
  detailedSummary: string;
  urgency: "LOW" | "MEDIUM" | "HIGH" | "EMERGENCY";
  safetyAlerts: string[];
  complexity: "SIMPLE" | "MODERATE" | "COMPLEX";
  estimatedPriceBdt: {
    min: number;
    max: number;
    suggestedBudget: number;
    note: string;
  };
  recommendedCategory: {
    id: string | null;
    name: string;
    confidence: number;
  };
  matchingServices: Array<{
    id: string;
    title: string;
    description: string;
    price: number;
    location: string;
    imageUrl: string | null;
    category: { id: string; name: string };
    technician: {
      id: string;
      experience: number;
      completedJobs: number;
      hourlyRate: number | null;
      isAvailable: boolean;
      user: {
        id: string;
        name: string;
        address: string | null;
        imageUrl: string | null;
      };
    };
  }>;
  diyTips: string[];
  questionsForTechnician: string[];
  providerUsed: string;
  analyzedImageCount: number;
}

const getApiBaseUrl = () => {
  const raw =
    process.env.NEXT_PUBLIC_API_ENDPOINT || "http://localhost:5000/api/";
  return raw.endsWith("/") ? raw : `${raw}/`;
};

export const getAiStatus = async () => {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}ai/status`, {
      method: "GET",
      credentials: "include",
    });
    const resData = await response.json().catch(() => null);
    return {
      success: response.ok && resData?.success !== false,
      status: response.status,
      data: resData,
      message: resData?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      message: err?.message || "Could not reach backend AI status endpoint.",
    };
  }
};

export interface CopilotSlot {
  start: string;
  end: string;
  label: string;
}

export interface CopilotServiceCard {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  imageUrl?: string | null;
  category: { id: string; name: string } | null;
  technician: {
    id: string;
    name: string;
    address: string | null;
    experience: number;
    completedJobs: number;
    hourlyRate: number | null;
    isAvailable: boolean;
  };
  freeSlots: CopilotSlot[];
  matchingSlots: CopilotSlot[];
  bookingUrl: string;
  technicianUrl: string;
}

export interface CopilotTechnicianCard {
  id: string;
  name: string;
  bio: string | null;
  address: string | null;
  imageUrl: string | null;
  experience: number;
  completedJobs: number;
  hourlyRate: number | null;
  rating: number;
  distanceKm: number | null;
  categories: Array<{ id: string; name: string }>;
  freeSlots: CopilotSlot[];
  matchingSlots: CopilotSlot[];
  profileUrl: string;
}

export interface CopilotSourceRef {
  id: string;
  title: string;
  sourceLabel: string;
  sourceRoute: string;
}

export interface CopilotChatResponse {
  reply: string;
  services: CopilotServiceCard[];
  technicians: CopilotTechnicianCard[];
  sources: CopilotSourceRef[];
  toolsUsed: string[];
  providerUsed: string;
}

export interface CopilotChatPayload {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  currentRoute?: string;
  userLocation?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  };
}

export const chatWithCopilot = async (payload: CopilotChatPayload) => {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}ai/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      credentials: "include",
    });

    const resData = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        data: resData,
        message:
          resData?.message ||
          `Server returned HTTP ${response.status} while contacting Copilot.`,
      };
    }

    return {
      success: resData?.success !== false,
      status: response.status,
      data: resData as {
        success: boolean;
        message: string;
        data: CopilotChatResponse;
      },
      message: resData?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      message:
        err?.message ||
        `Unable to connect to backend at ${baseUrl}. Make sure the server is running.`,
    };
  }
};

export const diagnoseProblem = async (formData: FormData) => {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}ai/diagnose`, {
      method: "POST",
      body: formData,
      credentials: "include",
    });

    const resData = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 404) {
        return {
          success: false,
          status: 404,
          message: `AI endpoint not found at ${baseUrl}ai/diagnose. Make sure your local server is running on port 5000 and NEXT_PUBLIC_API_ENDPOINT points to http://localhost:5000/api/.`,
        };
      }
      return {
        success: false,
        status: response.status,
        data: resData,
        message:
          resData?.message ||
          `Server returned HTTP ${response.status} while diagnosing.`,
      };
    }

    return {
      success: resData?.success !== false,
      status: response.status,
      data: resData as { success: boolean; message: string; data: DiagnosisResult },
      message: resData?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      message:
        err?.message ||
        `Unable to connect to backend at ${baseUrl}. Make sure the server is running.`,
    };
  }
};

export type DetectedLanguage = "bn" | "banglish" | "en";
export type TargetTranslationLanguage = "en" | "bn" | "banglish";

export interface BilingualNormalizedQuery {
  detectedLanguage: DetectedLanguage;
  originalQuery: string;
  normalizedEnglishQuery: string;
  englishSummary: string;
  keywords: string[];
  recommendedCategory: {
    id: string | null;
    name: string | null;
  };
  extractedLocation: string | null;
  coordinates: {
    latitude: number;
    longitude: number;
    label: string;
  } | null;
  maxPriceBdt: number | null;
  usedAi: boolean;
}

export interface BilingualJobAssistResult {
  detectedLanguage: DetectedLanguage;
  title: string;
  description: string;
  banglaTranslation: string;
  categoryId: string | null;
  categoryName: string | null;
  suggestedBudgetBdt: number | null;
  extractedLocation: string | null;
  coordinates: {
    latitude: number;
    longitude: number;
    label: string;
  } | null;
  usedAi: boolean;
}

export interface BilingualTranslationResult {
  sourceLanguage: DetectedLanguage;
  targetLanguage: TargetTranslationLanguage;
  translatedText: string;
  usedAi: boolean;
}

export const normalizeBilingualQuery = async (query: string) => {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}ai/bilingual/normalize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
      credentials: "include",
    });
    const resData = await response.json().catch(() => null);
    return {
      success: response.ok && resData?.success !== false,
      status: response.status,
      data: resData as {
        success: boolean;
        message: string;
        data: BilingualNormalizedQuery;
      },
      message: resData?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      message: err?.message || "Could not normalize query.",
    };
  }
};

export const assistBilingualJobRequest = async (text: string) => {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}ai/bilingual/job-assist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      credentials: "include",
    });
    const resData = await response.json().catch(() => null);
    return {
      success: response.ok && resData?.success !== false,
      status: response.status,
      data: resData as {
        success: boolean;
        message: string;
        data: BilingualJobAssistResult;
      },
      message: resData?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      message: err?.message || "Could not structure job request.",
    };
  }
};

export const translateBilingualText = async (payload: {
  text: string;
  targetLanguage: TargetTranslationLanguage;
  context?: "review" | "note" | "bio" | "service" | "task" | "general";
}) => {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}ai/bilingual/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "include",
    });
    const resData = await response.json().catch(() => null);
    return {
      success: response.ok && resData?.success !== false,
      status: response.status,
      data: resData as {
        success: boolean;
        message: string;
        data: BilingualTranslationResult;
      },
      message: resData?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 500,
      message: err?.message || "Could not translate text.",
    };
  }
};
