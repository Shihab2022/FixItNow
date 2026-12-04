/* eslint-disable @typescript-eslint/no-explicit-any */

export interface DiagnosisResult {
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
