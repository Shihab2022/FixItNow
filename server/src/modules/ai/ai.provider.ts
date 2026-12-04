import axios from "axios";
import config from "../../config";
import ApiError from "../../helpars/ApiError";
import httpStatus from "http-status";
import { AiRawDiagnosis, AiRawDiagnosisSchema, CategorySummary, ImageInput } from "./ai.types";

type ProviderId = "gemini" | "groq" | "openrouter" | "ollama";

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

const callGemini = async (
  prompt: string,
  images: ImageInput[],
): Promise<ProviderResult> => {
  const apiKey = config.ai.gemini_api_key;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const primaryModel = config.ai.gemini_model || "gemini-2.5-flash";
  const modelsToTry = Array.from(
    new Set([primaryModel, "gemini-2.0-flash", "gemini-1.5-flash"]),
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

  let lastError: any;
  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await axios.post(
        url,
        {
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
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
    } catch (err: any) {
      lastError = err;
      const status = err?.response?.status;
      // Try next fallback model if model is not found (404) or rate-limited (429)
      if (status === 404 || status === 429) continue;
      throw err;
    }
  }
  throw lastError;
};

const buildOpenAiVisionContent = (prompt: string, images: ImageInput[]) => {
  const content: any[] = [{ type: "text", text: prompt }];
  for (const img of images) {
    content.push({
      type: "image_url",
      image_url: {
        url: `data:${img.mimeType};base64,${img.buffer.toString("base64")}`,
      },
    });
  }
  return content;
};

const callGroq = async (
  prompt: string,
  images: ImageInput[],
): Promise<ProviderResult> => {
  const apiKey = config.ai.groq_api_key;
  if (!apiKey) throw new Error("GROQ_API_KEY not set");

  const model =
    config.ai.groq_model || "meta-llama/llama-4-scout-17b-16e-instruct";

  const res = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: buildOpenAiVisionContent(prompt, images),
        },
      ],
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: 45000,
    },
  );

  const text = res.data?.choices?.[0]?.message?.content || "";
  if (!text) throw new Error("Empty response from Groq");

  return {
    diagnosis: parseDiagnosis(text),
    providerUsed: `groq:${model}`,
  };
};

const callOpenRouter = async (
  prompt: string,
  images: ImageInput[],
): Promise<ProviderResult> => {
  const apiKey = config.ai.openrouter_api_key;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not set");

  const primaryModel =
    config.ai.openrouter_model || "google/gemini-2.0-flash-exp:free";
  const modelsToTry = Array.from(
    new Set([
      primaryModel,
      "qwen/qwen2.5-vl-72b-instruct:free",
      "meta-llama/llama-3.2-11b-vision-instruct:free",
    ]),
  );

  let lastError: any;
  for (const model of modelsToTry) {
    try {
      const res = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model,
          temperature: 0.2,
          messages: [
            {
              role: "user",
              content: buildOpenAiVisionContent(prompt, images),
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": config.front_end_base_url,
            "X-Title": "FixItNow Snap & Diagnose",
          },
          timeout: 45000,
        },
      );

      const text = res.data?.choices?.[0]?.message?.content || "";
      if (!text) throw new Error(`Empty response from OpenRouter (${model})`);

      return {
        diagnosis: parseDiagnosis(text),
        providerUsed: `openrouter:${model}`,
      };
    } catch (err: any) {
      lastError = err;
      const status = err?.response?.status;
      if (status === 404 || status === 429 || status === 503) continue;
      throw err;
    }
  }
  throw lastError;
};

const callOllama = async (
  prompt: string,
  images: ImageInput[],
): Promise<ProviderResult> => {
  const baseUrl = config.ai.ollama_base_url;
  if (!baseUrl) throw new Error("OLLAMA_BASE_URL not set");

  const model = config.ai.ollama_model || "llama3.2-vision";
  const cleanBase = baseUrl.replace(/\/+$/, "");

  const res = await axios.post(
    `${cleanBase}/api/chat`,
    {
      model,
      stream: false,
      format: "json",
      messages: [
        {
          role: "user",
          content: prompt,
          images: images.map((img) => img.buffer.toString("base64")),
        },
      ],
    },
    { timeout: 90000 },
  );

  const text = res.data?.message?.content || "";
  if (!text) throw new Error("Empty response from Ollama");

  return {
    diagnosis: parseDiagnosis(text),
    providerUsed: `ollama:${model}`,
  };
};

export const getConfiguredProviders = (): ProviderId[] => {
  const available: ProviderId[] = [];
  if (config.ai.gemini_api_key) available.push("gemini");
  if (config.ai.groq_api_key) available.push("groq");
  if (config.ai.openrouter_api_key) available.push("openrouter");
  if (config.ai.ollama_base_url) available.push("ollama");

  const preferred = config.ai.provider?.toLowerCase() as ProviderId | "auto" | undefined;
  if (preferred && preferred !== "auto" && available.includes(preferred)) {
    return [preferred, ...available.filter((p) => p !== preferred)];
  }
  return available;
};

export const runFreeMultimodalDiagnosis = async (
  categories: CategorySummary[],
  images: ImageInput[],
  description?: string,
  location?: string,
): Promise<ProviderResult> => {
  const providers = getConfiguredProviders();
  if (providers.length === 0) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "No free AI vision provider is configured. Set GEMINI_API_KEY (free at Google AI Studio), GROQ_API_KEY, OPENROUTER_API_KEY, or OLLAMA_BASE_URL in server/.env.",
    );
  }

  const prompt = buildPrompt(categories, description, location);
  const runners: Record<ProviderId, () => Promise<ProviderResult>> = {
    gemini: () => callGemini(prompt, images),
    groq: () => callGroq(prompt, images),
    openrouter: () => callOpenRouter(prompt, images),
    ollama: () => callOllama(prompt, images),
  };

  const errors: string[] = [];
  for (const provider of providers) {
    try {
      return await runners[provider]();
    } catch (err: any) {
      const detail =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        "Unknown error";
      console.error(`[AI Diagnose] Provider ${provider} failed:`, detail);
      errors.push(`${provider}: ${detail}`);
    }
  }

  throw new ApiError(
    httpStatus.BAD_GATEWAY,
    `All configured free AI providers failed (${errors.join(" | ")}). Please try again shortly.`,
  );
};
