import axios from "axios";
import config from "../../config";
import ApiError from "../../helpars/ApiError";
import httpStatus from "http-status";
import {
  AiRawDiagnosis,
  AiRawDiagnosisSchema,
  CategorySummary,
  ImageInput,
} from "./ai.types";

interface ProviderResult {
  diagnosis: AiRawDiagnosis;
  providerUsed: string;
}

const stripJsonFences = (raw: string): string => {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) return fenceMatch[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
};

const buildPrompt = (
  categories: CategorySummary[],
  description?: string,
  location?: string,
): string => {
  const categoryList =
    categories.length > 0
      ? categories
          .map(
            (c) =>
              `- id: "${c.id}", name: "${c.name}"${c.description ? `, description: "${c.description}"` : ""}`,
          )
          .join("\n")
      : "- No predefined categories available; suggest the closest standard home-service category name.";

  return `You are FixItNow's expert home-repair and appliance diagnostic assistant serving customers in Bangladesh (currency: BDT / Bangladeshi Taka ৳).

Analyze the uploaded photo(s) and/or customer description carefully to diagnose the home repair issue.
Customer description: ${description?.trim() ? `"${description.trim()}"` : "None provided (rely on the image(s))."}
Customer area/city: ${location?.trim() || "Bangladesh (general urban rates, e.g. Dhaka/Chattogram)"}

Available FixItNow service categories in the database:
${categoryList}

Return ONLY a valid JSON object (no markdown fences, no extra prose) matching this exact structure:
{
  "diagnosisTitle": "Short clear task title (max 80 chars, e.g. 'Leaking Kitchen Sink P-Trap Valve')",
  "likelyRootCause": "Plain-language explanation of what appears wrong and why it happens (2-4 sentences)",
  "detailedSummary": "Actionable technical summary suitable for a Job Request post so a technician understands the scope, symptoms, and visible condition",
  "urgency": "LOW" | "MEDIUM" | "HIGH" | "EMERGENCY",
  "safetyAlerts": ["Immediate safety action if hazardous, e.g. 'Shut off the main electrical breaker before touching the outlet'"],
  "complexity": "SIMPLE" | "MODERATE" | "COMPLEX",
  "estimatedPriceBdt": {
    "min": 500,
    "max": 1500,
    "suggestedBudget": 1000,
    "note": "Brief breakdown noting labor vs likely spare parts in BDT"
  },
  "recommendedCategoryId": "exact id from the category list above, or null if none match",
  "recommendedCategoryName": "exact name of the best matching category",
  "categoryConfidence": 0.92,
  "searchKeywords": ["3-6 lowercase keywords for matching services, e.g. leak, pipe, plumbing, sink"],
  "diyTips": ["Safe, non-hazardous preliminary checks the homeowner can verify before a technician arrives (keep empty [] if EMERGENCY or electrical/gas hazard)"],
  "questionsForTechnician": ["2-4 smart questions to ask the technician to confirm the final quote"]
}

Rules:
- Be conservative and safety-first. If there are sparks, burning smells, exposed live wires, gas leaks, or major flooding, set urgency to "EMERGENCY", include clear immediate shut-off instructions in safetyAlerts, and keep diyTips empty or strictly non-invasive.
- Estimate realistic repair prices in Bangladesh (BDT). Ensure min <= suggestedBudget <= max.
- Understand Bangla or Banglish descriptions if provided, and respond in clear English.`;
};

const parseDiagnosis = (rawText: string): AiRawDiagnosis => {
  const cleaned = stripJsonFences(rawText);
  const parsedJson = JSON.parse(cleaned);
  return AiRawDiagnosisSchema.parse(parsedJson);
};

export const isGeminiConfigured = (): boolean => {
  return Boolean(config.ai.gemini_api_key);
};

/** Discover active generateContent Gemini models from Google's ListModels API */
const discoverGeminiModels = async (apiKey: string): Promise<string[]> => {
  try {
    const res = await axios.get(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { timeout: 15000 },
    );
    const models: any[] = res.data?.models || [];
    const usable = models
      .filter(
        (m) =>
          typeof m?.name === "string" &&
          m.name.includes("gemini") &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          !m.name.includes("embedding") &&
          !m.name.includes("tts") &&
          !m.name.includes("image-generation"),
      )
      .map((m) => m.name.replace(/^models\//, ""));

    // Prefer flash models first (fast & free-tier friendly)
    usable.sort((a, b) => {
      const score = (name: string) => {
        if (name.includes("2.5-flash") && !name.includes("lite")) return 0;
        if (name.includes("2.5-flash")) return 1;
        if (name.includes("2.0-flash") && !name.includes("lite")) return 2;
        if (name.includes("flash")) return 3;
        return 4;
      };
      return score(a) - score(b);
    });

    return usable;
  } catch {
    return [];
  }
};

const invokeGeminiModel = async (
  apiKey: string,
  model: string,
  parts: any[],
  useJsonMimeType: boolean,
): Promise<ProviderResult> => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const generationConfig: Record<string, any> = { temperature: 0.2 };
  if (useJsonMimeType) {
    generationConfig.responseMimeType = "application/json";
  }

  const res = await axios.post(
    url,
    {
      contents: [{ role: "user", parts }],
      generationConfig,
    },
    { timeout: 45000 },
  );

  const text =
    res.data?.candidates?.[0]?.content?.parts
      ?.map((p: any) => p?.text || "")
      .join("") || "";
  if (!text) throw new Error(`Empty response from Gemini (${model})`);

  return {
    diagnosis: parseDiagnosis(text),
    providerUsed: `gemini:${model}`,
  };
};

export const runGeminiDiagnosis = async (
  categories: CategorySummary[],
  images: ImageInput[],
  description?: string,
  location?: string,
): Promise<ProviderResult> => {
  const apiKey = config.ai.gemini_api_key;
  if (!apiKey) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Gemini AI is not configured. Please set GEMINI_API_KEY in server/.env (free at Google AI Studio: https://aistudio.google.com/apikey).",
    );
  }

  const prompt = buildPrompt(categories, description, location);
  const primaryModel = config.ai.gemini_model || "gemini-2.5-flash";
  const initialCandidates = Array.from(
    new Set([
      primaryModel,
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash",
      "gemini-2.0-flash-lite",
    ]),
  );

  const parts: any[] = [{ text: prompt }];
  for (const img of images) {
    parts.push({
      inlineData: {
        mimeType: img.mimeType,
        data: img.buffer.toString("base64"),
      },
    });
  }

  const tried = new Set<string>();
  const errors: string[] = [];

  const tryCandidateList = async (candidates: string[]) => {
    for (const model of candidates) {
      if (tried.has(model)) continue;
      tried.add(model);
      try {
        return await invokeGeminiModel(apiKey, model, parts, true);
      } catch (err: any) {
        const status = err?.response?.status;
        const detail =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          "Unknown Gemini error";

        // Some models reject responseMimeType=application/json; retry plain JSON prompt
        if (
          status === 400 &&
          detail.toLowerCase().includes("responsemimetype")
        ) {
          try {
            return await invokeGeminiModel(apiKey, model, parts, false);
          } catch (retryErr: any) {
            const retryDetail =
              retryErr?.response?.data?.error?.message ||
              retryErr?.message ||
              "Retry failed";
            errors.push(`${model}: ${retryDetail}`);
            continue;
          }
        }

        errors.push(`${model} (${status || "ERR"}): ${detail}`);
        // Try next candidate if model not found, quota/rate-limited, or temporarily unavailable
        if (status === 404 || status === 429 || status === 503) {
          continue;
        }
        // Invalid API key / bad request stops immediately
        if (status === 400 || status === 401 || status === 403) {
          throw new ApiError(
            httpStatus.BAD_GATEWAY,
            `Gemini API error (${model}): ${detail}`,
          );
        }
      }
    }
    return null;
  };

  const firstAttempt = await tryCandidateList(initialCandidates);
  if (firstAttempt) return firstAttempt;

  // Fallback: query ListModels dynamically in case Google renamed/restricted aliases for this key
  const discovered = await discoverGeminiModels(apiKey);
  if (discovered.length > 0) {
    const secondAttempt = await tryCandidateList(discovered.slice(0, 5));
    if (secondAttempt) return secondAttempt;
  }

  const summary = errors[0] || "All Gemini models failed";
  console.error("[AI Diagnose] Gemini failed across models:", errors);

  throw new ApiError(
    httpStatus.BAD_GATEWAY,
    `Gemini diagnosis failed (${summary}). Please try again shortly.`,
  );
};
