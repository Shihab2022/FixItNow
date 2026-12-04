/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { apiHandler } from "@/lib/apiHandler";
import { apiMethods } from "@/app/constant";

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

export const getAiStatus = async () => {
  return apiHandler({
    baseURL: process.env.NEXT_PUBLIC_API_ENDPOINT,
    path: "ai/status",
    method: apiMethods.GET as keyof typeof apiMethods,
    formData: false,
    params: {},
  });
};

export const diagnoseProblem = async (formData: FormData) => {
  return apiHandler<{ success: boolean; message: string; data: DiagnosisResult }>({
    baseURL: process.env.NEXT_PUBLIC_API_ENDPOINT,
    path: "ai/diagnose",
    method: apiMethods.POST as keyof typeof apiMethods,
    formData: true,
    params: formData as any,
  });
};
