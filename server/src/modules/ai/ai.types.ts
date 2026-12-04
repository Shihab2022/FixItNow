import { z } from "zod";

export const UrgencyLevelSchema = z.enum(["LOW", "MEDIUM", "HIGH", "EMERGENCY"]);
export const ComplexityLevelSchema = z.enum(["SIMPLE", "MODERATE", "COMPLEX"]);

export const AiRawDiagnosisSchema = z.object({
  diagnosisTitle: z.string().min(3).max(120),
  likelyRootCause: z.string().min(5),
  detailedSummary: z.string().min(5),
  urgency: UrgencyLevelSchema,
  safetyAlerts: z.array(z.string()).default([]),
  complexity: ComplexityLevelSchema,
  estimatedPriceBdt: z.object({
    min: z.number().nonnegative(),
    max: z.number().nonnegative(),
    suggestedBudget: z.number().nonnegative(),
    note: z.string().default(""),
  }),
  recommendedCategoryId: z.string().nullable().optional(),
  recommendedCategoryName: z.string().min(1),
  categoryConfidence: z.number().min(0).max(1).default(0.8),
  searchKeywords: z.array(z.string()).default([]),
  diyTips: z.array(z.string()).default([]),
  questionsForTechnician: z.array(z.string()).default([]),
});

export type AiRawDiagnosis = z.infer<typeof AiRawDiagnosisSchema>;

export interface ImageInput {
  buffer: Buffer;
  mimeType: string;
  originalName?: string;
}

export interface DiagnoseInput {
  images: ImageInput[];
  description?: string;
  location?: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  description: string | null;
}
