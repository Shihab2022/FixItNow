import { z } from "zod";

export const UrgencyLevelSchema = z.enum(["LOW", "MEDIUM", "HIGH", "EMERGENCY"]);
export const ComplexityLevelSchema = z.enum(["SIMPLE", "MODERATE", "COMPLEX"]);
export const PhotoDetectionStatusSchema = z.enum([
  "NO_PHOTO",
  "MATCHED",
  "MISMATCH",
  "NOT_DETECTED",
]);

export const PhotoDetectionSchema = z.object({
  status: PhotoDetectionStatusSchema,
  detectedSubject: z.string().default(""),
  message: z.string().default(""),
});

export const AiRawDiagnosisSchema = z.object({
  photoDetection: PhotoDetectionSchema.default({
    status: "NO_PHOTO",
    detectedSubject: "",
    message: "",
  }),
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

export const CopilotChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

export const CopilotChatRequestSchema = z.object({
  message: z.string().trim().min(1, "Please enter a message.").max(1500),
  history: z.array(CopilotChatMessageSchema).max(20).optional().default([]),
  currentRoute: z.string().max(120).optional(),
  userLocation: z
    .object({
      latitude: z.number().min(-90).max(90).optional(),
      longitude: z.number().min(-180).max(180).optional(),
      address: z.string().max(250).optional(),
    })
    .optional(),
});

export type CopilotChatRequest = z.infer<typeof CopilotChatRequestSchema>;

export const BilingualNormalizeSchema = z.object({
  query: z.string().trim().min(1, "Search query is required.").max(500),
});

export const BilingualJobAssistSchema = z.object({
  text: z.string().trim().min(3, "Please describe the problem.").max(2000),
});

export const BilingualTranslateSchema = z.object({
  text: z.string().trim().min(1, "Text to translate is required.").max(3000),
  targetLanguage: z.enum(["en", "bn", "banglish"]).default("en"),
  context: z
    .enum(["review", "note", "bio", "service", "task", "general"])
    .optional(),
});
