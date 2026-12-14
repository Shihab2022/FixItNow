import { prisma } from "../../lib/prisma";
import ApiError from "../../helpars/ApiError";
import httpStatus from "http-status";
import { DiagnoseInput, CopilotChatRequest } from "./ai.types";
import {
  isGeminiConfigured,
  runGeminiDiagnosis,
} from "./ai.provider";
import { runGeminiCopilotChat } from "./copilot.provider";
import { CopilotExecutionContext } from "./copilot.tools";
import config from "../../config";

const getStatus = () => {
  const configured = isGeminiConfigured();
  return {
    configured,
    activeProviders: configured ? ["gemini"] : [],
    provider: {
      id: "gemini",
      envVar: "GEMINI_API_KEY",
      model: config.ai.gemini_model || "gemini-2.5-flash",
      signupNote: "Free tier via Google AI Studio (aistudio.google.com)",
    },
  };
};

const diagnoseIssue = async (input: DiagnoseInput) => {
  const hasImages = input.images && input.images.length > 0;
  const hasDescription = Boolean(input.description?.trim());

  if (!hasImages && !hasDescription) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Please upload 1–3 photos or enter a short description of the problem.",
    );
  }

  // Load active categories from PostgreSQL so the AI maps directly to real DB IDs
  const categories = await prisma.category.findMany({
    where: { status: true },
    select: { id: true, name: true, description: true },
    orderBy: { name: "asc" },
  });

  const { diagnosis, providerUsed } = await runGeminiDiagnosis(
    categories,
    input.images,
    input.description,
    input.location,
  );

  // Normalize photo detection status against actual uploaded image count
  const rawPhotoDetection = diagnosis.photoDetection;
  const photoDetection = !hasImages
    ? {
        status: "NO_PHOTO" as const,
        detectedSubject: "",
        message: "",
      }
    : rawPhotoDetection.status === "NO_PHOTO"
      ? {
          status: "NOT_DETECTED" as const,
          detectedSubject:
            rawPhotoDetection.detectedSubject ||
            "Unrecognized or non-matching image",
          message:
            rawPhotoDetection.message ||
            "The uploaded photo could not be detected as a matching home repair issue.",
        }
      : {
          status: rawPhotoDetection.status,
          detectedSubject: rawPhotoDetection.detectedSubject.trim(),
          message:
            rawPhotoDetection.message.trim() ||
            (rawPhotoDetection.status === "MATCHED"
              ? "Repair issue detected in the uploaded photo."
              : "Uploaded photo was not detected as matching a home repair issue."),
        };

  // When only photo(s) were uploaded (no description) and no repair issue was detected,
  // avoid returning a fabricated repair diagnosis or unrelated service listings.
  const hasDiagnosis = !(
    hasImages &&
    !hasDescription &&
    photoDetection.status !== "MATCHED"
  );

  // Resolve & verify category ID against DB records
  let matchedCategory = hasDiagnosis
    ? categories.find((c) => c.id === diagnosis.recommendedCategoryId)
    : undefined;
  if (hasDiagnosis && !matchedCategory && diagnosis.recommendedCategoryName) {
    const targetName = diagnosis.recommendedCategoryName.toLowerCase();
    matchedCategory =
      categories.find((c) => c.name.toLowerCase() === targetName) ||
      categories.find(
        (c) =>
          c.name.toLowerCase().includes(targetName) ||
          targetName.includes(c.name.toLowerCase()),
      );
  }

  // Find matching active services (prioritizing recommended category + keywords)
  const keywords = hasDiagnosis
    ? (diagnosis.searchKeywords || [])
        .map((k) => k.trim())
        .filter((k) => k.length >= 2)
        .slice(0, 5)
    : [];

  const keywordOrFilters = keywords.flatMap((kw) => [
    { title: { contains: kw, mode: "insensitive" as const } },
    { description: { contains: kw, mode: "insensitive" as const } },
  ]);

  const serviceInclude = {
    category: { select: { id: true, name: true } },
    technician: {
      select: {
        id: true,
        experience: true,
        completedJobs: true,
        hourlyRate: true,
        isAvailable: true,
        user: {
          select: { id: true, name: true, address: true, imageUrl: true },
        },
      },
    },
  };

  let matchingServices =
    hasDiagnosis && (matchedCategory || keywordOrFilters.length > 0)
      ? await prisma.service.findMany({
          where: {
            status: true,
            ...(matchedCategory
              ? { categoryId: matchedCategory.id }
              : { OR: keywordOrFilters }),
          },
          take: 6,
          orderBy: { createdAt: "desc" },
          include: serviceInclude,
        })
      : [];

  // If category had no direct services yet, fallback to keyword matches across all categories
  if (
    hasDiagnosis &&
    matchingServices.length === 0 &&
    keywordOrFilters.length > 0
  ) {
    matchingServices = await prisma.service.findMany({
      where: {
        status: true,
        OR: keywordOrFilters,
      },
      take: 6,
      orderBy: { createdAt: "desc" },
      include: serviceInclude,
    });
  }

  // Normalize BDT price range cleanly
  const minPrice = hasDiagnosis
    ? Math.max(0, Math.round(diagnosis.estimatedPriceBdt.min))
    : 0;
  const maxPrice = hasDiagnosis
    ? Math.max(minPrice, Math.round(diagnosis.estimatedPriceBdt.max))
    : 0;
  const suggestedBudget = hasDiagnosis
    ? Math.min(
        maxPrice,
        Math.max(
          minPrice,
          Math.round(diagnosis.estimatedPriceBdt.suggestedBudget),
        ),
      )
    : 0;

  return {
    hasDiagnosis,
    photoDetection,
    diagnosisTitle: diagnosis.diagnosisTitle,
    likelyRootCause: diagnosis.likelyRootCause,
    detailedSummary: diagnosis.detailedSummary,
    urgency: diagnosis.urgency,
    safetyAlerts: hasDiagnosis ? diagnosis.safetyAlerts : [],
    complexity: diagnosis.complexity,
    estimatedPriceBdt: {
      min: minPrice,
      max: maxPrice,
      suggestedBudget,
      note: diagnosis.estimatedPriceBdt.note,
    },
    recommendedCategory: {
      id: matchedCategory?.id ?? null,
      name: hasDiagnosis
        ? matchedCategory?.name ?? diagnosis.recommendedCategoryName
        : "Not Detected",
      confidence: hasDiagnosis ? diagnosis.categoryConfidence : 0,
    },
    matchingServices,
    diyTips: hasDiagnosis ? diagnosis.diyTips : [],
    questionsForTechnician: hasDiagnosis
      ? diagnosis.questionsForTechnician
      : [],
    providerUsed,
    analyzedImageCount: input.images.length,
  };
};

const chatWithCopilot = async (
  input: CopilotChatRequest,
  userId?: string,
) => {
  let userLocation = input.userLocation;

  // Enrich location from logged-in user's saved profile when client hasn't shared GPS
  if (
    userId &&
    (!userLocation ||
      (userLocation.latitude === undefined &&
        userLocation.longitude === undefined))
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { latitude: true, longitude: true, address: true },
    });
    if (user && (user.latitude !== null || user.address)) {
      userLocation = {
        latitude: user.latitude ?? undefined,
        longitude: user.longitude ?? undefined,
        address: userLocation?.address || user.address || undefined,
      };
    }
  }

  const ctx: CopilotExecutionContext = {
    userLocation,
    collectedServices: new Map(),
    collectedTechnicians: new Map(),
    collectedSources: new Map(),
    toolsUsed: [],
  };

  const { reply, providerUsed } = await runGeminiCopilotChat({
    message: input.message,
    history: input.history || [],
    currentRoute: input.currentRoute,
    ctx,
  });

  return {
    reply,
    services: Array.from(ctx.collectedServices.values()),
    technicians: Array.from(ctx.collectedTechnicians.values()),
    sources: Array.from(ctx.collectedSources.values()),
    toolsUsed: Array.from(new Set(ctx.toolsUsed)),
    providerUsed,
  };
};

export const AiService = {
  getStatus,
  diagnoseIssue,
  chatWithCopilot,
};
