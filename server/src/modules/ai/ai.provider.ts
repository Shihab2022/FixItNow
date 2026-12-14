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
  hasImages: boolean,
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

  const hasDescription = Boolean(description?.trim());

  return `You are NearFix's expert home-repair and appliance diagnostic assistant serving customers in Bangladesh (currency: BDT / Bangladeshi Taka ৳).

Analyze the uploaded photo(s) and/or customer description carefully to diagnose the home repair issue.
Uploaded photo(s) attached: ${hasImages ? "YES" : "NO"}
Customer description: ${hasDescription ? `"${description!.trim()}"` : "None provided (rely on the image(s))."}
Customer area/city: ${location?.trim() || "Bangladesh (general urban rates, e.g. Dhaka/Chattogram)"}

Available NearFix service categories in the database:
${categoryList}

Return ONLY a valid JSON object (no markdown fences, no extra prose) matching this exact structure:
{
  "photoDetection": {
    "status": "NO_PHOTO" | "MATCHED" | "MISMATCH" | "NOT_DETECTED",
    "detectedSubject": "Brief factual description of what is actually visible in the uploaded photo(s), or empty string if NO_PHOTO",
    "message": "Clear explanation of whether the uploaded photo was detected and matched to a home repair issue, or empty string if NO_PHOTO"
  },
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

Photo Detection & Verification Rules (CRITICAL):
- If Uploaded photo(s) attached is NO:
  - Set photoDetection.status to "NO_PHOTO", detectedSubject to "", and message to "".
- If Uploaded photo(s) attached is YES (NEVER return "NO_PHOTO" when images are attached):
  1. First inspect the actual image(s) independently of the customer description and describe what is truly visible in photoDetection.detectedSubject (e.g., "Exterior view of a residential house", "Kitchen sink cabinet and leaking P-trap pipe", "Blurry dark photo with no clear subject").
  2. Check if the photo genuinely shows a specific home repair, appliance, plumbing, electrical, carpentry, painting, or maintenance defect/subject AND whether it matches the customer's description (if provided).
  3. Use "MATCHED" ONLY when the photo clearly shows a relevant home repair/maintenance subject AND matches the customer's description (if provided). Set message to a brief confirmation (e.g., "Detected leaking under-sink pipe in the uploaded photo.").
  4. Use "MISMATCH" when the photo clearly shows something different from the customer's description (for example: customer describes a leaking kitchen sink pipe, but the photo shows a house exterior, a car, a person, a landscape, or a completely different appliance). In this case:
     - Set photoDetection.message to clearly state that the uploaded photo was NOT detected as matching the described issue (naming what the photo actually shows) and that the diagnosis is based on the written description only.
     - Still provide the complete diagnosis, root cause, BDT cost estimate, category, diyTips, and questionsForTechnician based on the customer's written description.
  5. Use "NOT_DETECTED" when no home repair or maintenance issue can be detected in the photo (e.g., an unrelated normal scene like a house exterior, selfie, food, nature, random object, or a too-blurry/dark/unreadable photo):
     - If a customer description WAS provided: still diagnose the issue based on the written description, and state in photoDetection.message that no matching repair issue was detected in the uploaded photo so the diagnosis is based on the description only.
     - If NO customer description was provided: do NOT invent or guess a repair defect. Set diagnosisTitle to "No Repair Issue Detected in Photo", likelyRootCause and detailedSummary to explain what was seen and why no repair issue could be identified, urgency to "LOW", complexity to "SIMPLE", safetyAlerts to [], estimatedPriceBdt to { "min": 0, "max": 0, "suggestedBudget": 0, "note": "Upload a clear close-up photo of the issue or add a description to estimate repair cost." }, recommendedCategoryId to null, recommendedCategoryName to "General", categoryConfidence to 0, searchKeywords to [], diyTips to [], questionsForTechnician to [], and set photoDetection.message asking the customer to upload a clear close-up photo of the actual problem or describe it in text.

General Rules:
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

    // Prefer latest flash models first (fast & free-tier friendly)
    usable.sort((a, b) => {
      const score = (name: string) => {
        if (name.includes("3.5-flash-lite")) return 0;
        if (name.includes("flash-lite-latest")) return 1;
        if (name.includes("flash-latest")) return 2;
        if (name.includes("3.5-flash")) return 3;
        if (name.includes("2.5-flash-lite")) return 4;
        if (name.includes("2.5-flash")) return 5;
        if (name.includes("2.0-flash")) return 6;
        if (name.includes("flash")) return 7;
        return 8;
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

  const prompt = buildPrompt(
    categories,
    images.length > 0,
    description,
    location,
  );
  const primaryModel = config.ai.gemini_model || "gemini-flash-lite-latest";
  const initialCandidates = Array.from(
    new Set([
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
      primaryModel,
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash",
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

  console.error("[AI Diagnose] Gemini failed across models:", errors);

  const friendlyMessage = errors.some((e) => e.includes("(429)"))
    ? "AI diagnosis is busy due to rate limits. Please wait a few seconds and try again."
    : errors.every((e) => e.includes("(404)"))
      ? "The configured AI model is currently unavailable on this API key. Please try again later."
      : "AI diagnosis is temporarily unavailable right now. Please try again shortly.";

  throw new ApiError(httpStatus.BAD_GATEWAY, friendlyMessage);
};
