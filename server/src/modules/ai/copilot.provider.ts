import axios from "axios";
import httpStatus from "http-status";
import config from "../../config";
import ApiError from "../../helpars/ApiError";
import { nowInPlatformTimezone, PLATFORM_TIMEZONE } from "../../utils/bookingTime";
import {
  COPILOT_TOOL_DECLARATIONS,
  CopilotExecutionContext,
  executeCopilotTool,
} from "./copilot.tools";

export interface CopilotHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

const getTomorrowDateKey = (todayKey: string): string => {
  const base = new Date(`${todayKey}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + 1);
  return base.toISOString().slice(0, 10);
};

const getPlatformNowLabel = (): string => {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: PLATFORM_TIMEZONE,
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());
};

const buildSystemPrompt = (
  currentRoute?: string,
  userLocation?: { latitude?: number; longitude?: number; address?: string },
): string => {
  const { dateKey: todayKey } = nowInPlatformTimezone();
  const tomorrowKey = getTomorrowDateKey(todayKey);
  const nowLabel = getPlatformNowLabel();

  const locationHint =
    userLocation?.address ||
    (userLocation?.latitude !== undefined && userLocation?.longitude !== undefined
      ? `Coordinates (${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)})`
      : "Not shared yet");

  return `You are the NearFix Booking & Support Copilot — a helpful, accurate AI assistant for NearFix, a home-service marketplace in Bangladesh (currency: BDT / ৳).

Current context:
- Platform timezone: ${PLATFORM_TIMEZONE}
- Current date/time: ${nowLabel} (Today = ${todayKey}, Tomorrow = ${tomorrowKey})
- User's current page: ${currentRoute || "/"}
- User's known location: ${locationHint}

Strict grounding & tool-use rules:
1. NEVER fabricate or guess services, prices, technician names, ratings, distances, or available time slots. ALWAYS call the provided tools to look up live database records.
2. For service/technician searches (e.g. "I need an electrician in Mirpur tomorrow after 4 PM under 1500 BDT"):
   - Convert relative dates ("today", "tomorrow", weekday names) into exact YYYY-MM-DD dates using Today=${todayKey} and Tomorrow=${tomorrowKey}.
   - Convert time constraints ("after 4 PM" -> afterTime="16:00", "morning" -> beforeTime="12:00", etc.) into 24-hour HH:MM strings.
   - Call \`search_services_and_availability\` with categoryNameOrId, location, maxPrice, date, and afterTime/beforeTime.
   - If helpful (or if the user asks for nearby technicians or service search returns few matches), also call \`search_nearby_technicians\` with locationName, categoryNameOrId, date, and afterTime.
   - If you need specific free slots for a technician on a date, call \`get_technician_free_slots\`.
3. For policy, FAQ, Terms, Privacy, Support, booking lifecycle, auto-cancellation, 2-hour cancellation window, or SSLCOMMERZ refund questions:
   - ALWAYS call \`search_support_and_policy_docs\` first and ground your answer strictly in the retrieved NearFix documentation.
4. Bilingual Bangla / Banglish / English Assistant:
   - Fluently understand Bangla (বাংলা script, e.g., "ধানমন্ডিতে এসি টেকনিশিয়ান লাগবে, ঠান্ডা হচ্ছে না") and Banglish (e.g., "AC thanda hocche na, Dhanmondi te technician lagbe" or "Mirpur e electrician lagbe kal bikal 4 tar por").
   - ALWAYS normalize Bangla/Banglish queries into English category/keyword/location tool arguments (\`query\`, \`categoryNameOrId\`, \`location\`/\`locationName\`) before calling \`search_services_and_availability\` or \`search_nearby_technicians\`.
   - If the user writes in Bangla, reply naturally in clear Bangla (keeping BDT ৳ amounts, area names, and slot times clear) or match Banglish/English smoothly.
5. No-slot / no-match handling:
   - If a tool returns 0 matching services/technicians or empty \`matchingSlots\` for the requested date/time, DO NOT keep retrying the same tool call. Stop calling tools and clearly inform the user that no free slots matched their requested time, share any alternative \`allFreeSlotsOnDate\` if present, or suggest trying another time window or posting a Job Request.
6. Keep replies concise, actionable, and easy to scan in a floating chat widget (short paragraphs or bullet points). When services or technicians are found, summarize the best matches with price (BDT), area/distance, and matching free slots, and let the user know they can click the attached cards below to book or view profiles.`;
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

const runChatWithModel = async (
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: CopilotHistoryMessage[],
  userMessage: string,
  ctx: CopilotExecutionContext,
): Promise<{ reply: string; providerUsed: string }> => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const contents: any[] = [
    ...history.slice(-10).map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    })),
    {
      role: "user",
      parts: [{ text: userMessage }],
    },
  ];

  const MAX_TOOL_TURNS = 5;

  for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
    const res = await axios.post(
      url,
      {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        tools: [{ functionDeclarations: COPILOT_TOOL_DECLARATIONS }],
        generationConfig: {
          temperature: 0.25,
        },
      },
      { timeout: 45000 },
    );

    const candidateContent = res.data?.candidates?.[0]?.content;
    const parts: any[] = candidateContent?.parts || [];
    const functionCalls = parts.filter((p) => Boolean(p?.functionCall));

    if (functionCalls.length > 0) {
      contents.push({
        role: "model",
        parts,
      });

      const functionResponses = await Promise.all(
        functionCalls.map(async (part) => {
          const fnName = String(part.functionCall?.name || "");
          const fnArgs =
            (part.functionCall?.args as Record<string, any>) || {};
          let result: Record<string, any>;
          try {
            result = await executeCopilotTool(fnName, fnArgs, ctx);
          } catch (toolErr: any) {
            result = {
              error: toolErr?.message || `Tool ${fnName} execution failed.`,
            };
          }
          return {
            functionResponse: {
              name: fnName,
              response: result,
            },
          };
        }),
      );

      contents.push({
        role: "user",
        parts: functionResponses,
      });
      continue;
    }

    const text = parts
      .map((p) => p?.text || "")
      .join("")
      .trim();

    if (!text) {
      if (ctx.toolsUsed.length > 0) {
        return {
          reply: buildGroundedFallbackReply(ctx),
          providerUsed: `gemini:${model}`,
        };
      }
      throw new Error(`Empty text response from Gemini (${model})`);
    }

    return {
      reply: text,
      providerUsed: `gemini:${model}`,
    };
  }

  if (ctx.toolsUsed.length > 0) {
    return {
      reply: buildGroundedFallbackReply(ctx),
      providerUsed: `gemini:${model}`,
    };
  }

  throw new Error(`Exceeded max tool-calling turns on ${model}`);
};

let lastWorkingCopilotModel: string | null = null;

const buildGroundedFallbackReply = (ctx: CopilotExecutionContext): string => {
  const services = Array.from(ctx.collectedServices.values());
  const technicians = Array.from(ctx.collectedTechnicians.values());
  const sources = Array.from(ctx.collectedSources.values());

  if (services.length > 0 || technicians.length > 0) {
    const anyMatchingSlot =
      services.some((s) => s.matchingSlots.length > 0) ||
      technicians.some((t) => t.matchingSlots.length > 0);
    const anyFreeSlot =
      services.some((s) => s.freeSlots.length > 0) ||
      technicians.some((t) => t.freeSlots.length > 0);

    if (!anyMatchingSlot && anyFreeSlot) {
      return `I found **${services.length} service(s)** and **${technicians.length} technician(s)** matching your request, but **no free time slots matched your exact requested time window**. You can check their alternative available slots on the cards below or try a different time/date.`;
    }
    if (!anyMatchingSlot && !anyFreeSlot) {
      return `I found **${services.length} service(s)** and **${technicians.length} technician(s)** matching your request, though **no available booking slots were found** for the checked date. Check the cards below to view their profiles or try another date.`;
    }
    return `Here are the top matching **NearFix services and technicians** with available time slots. Click any card below to book or view their profile.`;
  }

  if (sources.length > 0) {
    return `Here are the relevant **NearFix support and policy references** for your question. Open any attached source below for full details.`;
  }

  return "No matching services, technicians, or free time slots were found for your request right now. Try adjusting your date/time, widening your area or budget, or posting a Job Request on NearFix so nearby technicians can apply.";
};

const formatFriendlyCopilotError = (
  errors: Array<{ model: string; status?: number; detail: string }>,
): string => {
  const hasAuthError = errors.some((e) => e.status === 401 || e.status === 403);
  if (hasAuthError) {
    return "AI Copilot could not authenticate with the AI service. Please contact the administrator to verify the Gemini API key.";
  }

  const hasRateLimit = errors.some((e) => e.status === 429);
  if (hasRateLimit) {
    return "AI Copilot is currently busy due to rate limits. Please wait a few seconds and try again, or browse Services and Live Map directly.";
  }

  const hasUnavailable = errors.some((e) => e.status === 503);
  if (hasUnavailable) {
    return "AI Copilot is temporarily overloaded. Please try again in a moment, or search Services and Live Map directly.";
  }

  const all404 = errors.length > 0 && errors.every((e) => e.status === 404);
  if (all404) {
    return "The configured AI model is currently unavailable for this API key. Please try again later or search Services and Live Map directly.";
  }

  return "AI Copilot is temporarily unavailable right now. Please try again shortly, or browse Services and Live Map directly.";
};

export const runGeminiCopilotChat = async (params: {
  message: string;
  history: CopilotHistoryMessage[];
  currentRoute?: string;
  ctx: CopilotExecutionContext;
}): Promise<{ reply: string; providerUsed: string }> => {
  const apiKey = config.ai.gemini_api_key;
  if (!apiKey) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "AI Copilot is not configured yet. Please add GEMINI_API_KEY in server/.env.",
    );
  }

  const systemPrompt = buildSystemPrompt(
    params.currentRoute,
    params.ctx.userLocation,
  );

  const primaryModel = config.ai.gemini_model || "gemini-flash-lite-latest";
  const initialCandidates = Array.from(
    new Set([
      ...(lastWorkingCopilotModel ? [lastWorkingCopilotModel] : []),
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

  const tried = new Set<string>();
  const errors: Array<{ model: string; status?: number; detail: string }> = [];

  const tryCandidates = async (candidates: string[]) => {
    for (const model of candidates) {
      if (tried.has(model)) continue;
      tried.add(model);
      try {
        const res = await runChatWithModel(
          apiKey,
          model,
          systemPrompt,
          params.history,
          params.message,
          params.ctx,
        );
        lastWorkingCopilotModel = model;
        return res;
      } catch (err: any) {
        const status = err?.response?.status as number | undefined;
        const detail =
          err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          err?.message ||
          "Unknown Gemini error";
        errors.push({ model, status, detail });

        if (status === 404 || status === 429 || status === 503 || status === 400) {
          continue;
        }
        if (status === 401 || status === 403) {
          console.error(`[AI Copilot] Auth error on ${model}:`, detail);
          throw new ApiError(
            httpStatus.BAD_GATEWAY,
            formatFriendlyCopilotError([{ model, status, detail }]),
          );
        }
      }
    }
    return null;
  };

  const first = await tryCandidates(initialCandidates);
  if (first) return first;

  const discovered = await discoverGeminiModels(apiKey);
  if (discovered.length > 0) {
    const second = await tryCandidates(discovered.slice(0, 6));
    if (second) return second;
  }

  // If tools already fetched live DB results before the follow-up LLM turn failed,
  // still give the user a grounded, helpful answer instead of failing the request.
  if (params.ctx.toolsUsed.length > 0) {
    return {
      reply: buildGroundedFallbackReply(params.ctx),
      providerUsed: "nearfix-grounded-fallback",
    };
  }

  console.error("[AI Copilot] Gemini failed across models:", errors);
  throw new ApiError(
    httpStatus.BAD_GATEWAY,
    formatFriendlyCopilotError(errors),
  );
};
