import axios from "axios";
import config from "../../config";
import { prisma } from "../../lib/prisma";
import { CategorySummary } from "./ai.types";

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

const BANGLA_SCRIPT_RE = /[\u0980-\u09FF]/;

const BANGLISH_MARKER_RE =
  /\b(hocche|hoche|lagbe|lagbo|chai|dorkar|korbe|korbo|kortese|korte|kaj|kaaj|mistri|mistiri|thanda|gorom|garam|pani|paani|pipe|fete|fata|pore|porche|porse|nosto|nasto|bhanga|bhenge|chalu|bondho|bati|pankha|bijli|bidyut|dorja|janala|tala|chabi|rong|deyal|porishkar|saf|dhoa|kothay|kache|ekhane|ajke|aj|kal|kalke|bikal|sokal|raat|rat|taka|tk|te|er|ta|na|amar|amader|bashay|basay|ghore|rannaghor|bathroom|gosolkhana)\b/i;

interface BilingualLexiconEntry {
  patterns: RegExp[];
  keywords: string[];
  categoryHints: string[];
  englishConcept: string;
  defaultBudget?: number;
}

const LEXICON: BilingualLexiconEntry[] = [
  {
    patterns: [
      /\bac\b/i,
      /এসি/i,
      /thanda/i,
      /ঠান্ডা/i,
      /cool(?:ing)?/i,
      /compressor/i,
      /split ac/i,
      /garam batash/i,
      /গরম বাতাস/i,
    ],
    keywords: ["ac", "air conditioner", "cooling", "ac repair", "hvac"],
    categoryHints: ["ac", "cooling", "hvac", "appliance"],
    englishConcept: "AC / cooling repair",
    defaultBudget: 1500,
  },
  {
    patterns: [
      /pani/i,
      /paani/i,
      /পানি/i,
      /জল/i,
      /pipe/i,
      /পাইপ/i,
      /sink/i,
      /সিঙ্ক/i,
      /kol\b/i,
      /কল/i,
      /tap/i,
      /ট্যাপ/i,
      /leak/i,
      /লিকেজ/i,
      /porche|porse|pore/i,
      /পড়ছে|পড়ছে/i,
      /commode|toilet|bathroom|gosolkhana|বেসিন|বাথরুম/i,
      /tanki|টাঙ্কি|water tank|motor/i,
    ],
    keywords: ["plumbing", "plumber", "pipe", "leak", "water", "sink", "tap"],
    categoryHints: ["plumb", "water", "pipe"],
    englishConcept: "plumbing / water leak repair",
    defaultBudget: 1000,
  },
  {
    patterns: [
      /electric(?:ian|al)?/i,
      /ইলেকট্রিশিয়ান|ইলেকট্রিক|বিদ্যুৎ|কারেন্ট/i,
      /bijli|bidyut|current/i,
      /switch|সুইচ|socket|সকেট|plug|প্লাগ/i,
      /fan|pankha|ফ্যান|পাখা/i,
      /light|bati|লাইট|বাতি|bulb/i,
      /wire|tar|তার|wiring|short circuit|breaker|ips|ইপএস/i,
    ],
    keywords: [
      "electrical",
      "electrician",
      "wiring",
      "switch",
      "fan",
      "light",
    ],
    categoryHints: ["electr", "wiring"],
    englishConcept: "electrical repair",
    defaultBudget: 900,
  },
  {
    patterns: [
      /fridge|ফ্রিজ|refrigerator|deep freezer|washing machine|ওয়াশিং মেশিন|oven|ওভেন|microwave|geyser|গিজার|tv|টিভি/i,
    ],
    keywords: ["appliance", "fridge", "refrigerator", "repair", "technician"],
    categoryHints: ["appliance", "fridge", "electronic", "ac"],
    englishConcept: "home appliance repair",
    defaultBudget: 1400,
  },
  {
    patterns: [
      /dorja|দরজা|janala|জানালা|tala|তালা|chabi|চাবি|lock|door|kath|কাঠ|furniture|ফার্নিচার|almari|আলমারি|mistri|মিস্ত্রি/i,
    ],
    keywords: ["carpentry", "carpenter", "door", "lock", "furniture", "wood"],
    categoryHints: ["carpent", "wood", "furniture", "lock"],
    englishConcept: "carpentry / door & lock repair",
    defaultBudget: 1200,
  },
  {
    patterns: [
      /rong|রং|রঙ|paint|পেইন্ট|deyal|দেয়াল|দেয়াল|wall|damp|ড্যাম্প|crack|ফাটল/i,
    ],
    keywords: ["painting", "painter", "wall", "damp", "paint", "repair"],
    categoryHints: ["paint", "wall", "renovation", "mason"],
    englishConcept: "wall painting / damp repair",
    defaultBudget: 2500,
  },
  {
    patterns: [
      /porishkar|পরিষ্কার|saf|সাফ|clean(?:ing)?|wash|ধোয়া|ধুতে|tank clean|sofa clean/i,
    ],
    keywords: ["cleaning", "cleaner", "deep clean", "wash", "sanitization"],
    categoryHints: ["clean"],
    englishConcept: "home cleaning service",
    defaultBudget: 1500,
  },
];

const BD_LOCATIONS: Array<{
  patterns: RegExp[];
  name: string;
  lat: number;
  lng: number;
  label: string;
}> = [
  {
    patterns: [/dhanmondi|ধানমন্ডি/i],
    name: "Dhanmondi",
    lat: 23.7461,
    lng: 90.3742,
    label: "Dhanmondi, Dhaka",
  },
  {
    patterns: [/mirpur|মিরপুর/i],
    name: "Mirpur",
    lat: 23.8223,
    lng: 90.3654,
    label: "Mirpur, Dhaka",
  },
  {
    patterns: [/uttara|উত্তরা/i],
    name: "Uttara",
    lat: 23.8759,
    lng: 90.3795,
    label: "Uttara, Dhaka",
  },
  {
    patterns: [/gulshan|গুলশান/i],
    name: "Gulshan",
    lat: 23.7925,
    lng: 90.4078,
    label: "Gulshan, Dhaka",
  },
  {
    patterns: [/banani|বনানী/i],
    name: "Banani",
    lat: 23.7937,
    lng: 90.4066,
    label: "Banani, Dhaka",
  },
  {
    patterns: [/mohammadpur|মোহাম্মদপুর/i],
    name: "Mohammadpur",
    lat: 23.7662,
    lng: 90.3589,
    label: "Mohammadpur, Dhaka",
  },
  {
    patterns: [/bashundhara|বসুন্ধরা/i],
    name: "Bashundhara",
    lat: 23.8191,
    lng: 90.4526,
    label: "Bashundhara R/A, Dhaka",
  },
  {
    patterns: [/badda|বাড্ডা/i],
    name: "Badda",
    lat: 23.7805,
    lng: 90.4267,
    label: "Badda, Dhaka",
  },
  {
    patterns: [/rampura|রামপুরা/i],
    name: "Rampura",
    lat: 23.7615,
    lng: 90.4209,
    label: "Rampura, Dhaka",
  },
  {
    patterns: [/motijheel|মতিঝিল/i],
    name: "Motijheel",
    lat: 23.733,
    lng: 90.4172,
    label: "Motijheel, Dhaka",
  },
  {
    patterns: [/farmgate|ফার্মগেট/i],
    name: "Farmgate",
    lat: 23.7561,
    lng: 90.3872,
    label: "Farmgate, Dhaka",
  },
  {
    patterns: [/khilgaon|খিলগাঁও/i],
    name: "Khilgaon",
    lat: 23.7514,
    lng: 90.4256,
    label: "Khilgaon, Dhaka",
  },
  {
    patterns: [/savar|সাভার/i],
    name: "Savar",
    lat: 23.8583,
    lng: 90.2667,
    label: "Savar, Dhaka",
  },
  {
    patterns: [/gazipur|গাজীপুর/i],
    name: "Gazipur",
    lat: 23.9999,
    lng: 90.4203,
    label: "Gazipur",
  },
  {
    patterns: [/narayanganj|নারায়ণগঞ্জ|নারায়ণগঞ্জ/i],
    name: "Narayanganj",
    lat: 23.6238,
    lng: 90.5,
    label: "Narayanganj",
  },
  {
    patterns: [/chattogram|chittagong|চট্টগ্রাম|\bctg\b/i],
    name: "Chattogram",
    lat: 22.3569,
    lng: 91.7832,
    label: "Chattogram",
  },
  {
    patterns: [/sylhet|সিলেট/i],
    name: "Sylhet",
    lat: 24.8949,
    lng: 91.8687,
    label: "Sylhet",
  },
  {
    patterns: [/rajshahi|রাজশাহী/i],
    name: "Rajshahi",
    lat: 24.3745,
    lng: 88.6042,
    label: "Rajshahi",
  },
  {
    patterns: [/khulna|খুলনা/i],
    name: "Khulna",
    lat: 22.8456,
    lng: 89.5403,
    label: "Khulna",
  },
  {
    patterns: [/dhaka|ঢাকা/i],
    name: "Dhaka",
    lat: 23.8103,
    lng: 90.4125,
    label: "Dhaka",
  },
];

const BANGLA_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

const toAsciiDigits = (input: string): string =>
  input.replace(/[০-৯]/g, (d) => BANGLA_DIGITS[d] || d);

export const detectQueryLanguage = (text: string): DetectedLanguage => {
  const trimmed = text.trim();
  if (!trimmed) return "en";
  if (BANGLA_SCRIPT_RE.test(trimmed)) return "bn";
  if (BANGLISH_MARKER_RE.test(trimmed)) return "banglish";
  return "en";
};

const extractLocationFromText = (
  text: string,
): {
  name: string;
  coordinates: { latitude: number; longitude: number; label: string };
} | null => {
  for (const loc of BD_LOCATIONS) {
    if (loc.patterns.some((p) => p.test(text))) {
      return {
        name: loc.name,
        coordinates: {
          latitude: loc.lat,
          longitude: loc.lng,
          label: loc.label,
        },
      };
    }
  }
  return null;
};

const extractMaxPriceFromText = (text: string): number | null => {
  const ascii = toAsciiDigits(text);
  const match = ascii.match(
    /(?:under|below|within|max|budget|kom|niche|moddhe|ভিতর|ভিতরে|নিচে|মধ্যে)?\s*(\d{3,6})\s*(?:bdt|tk|taka|টাকা|৳)/i,
  );
  if (match?.[1]) {
    const val = Number(match[1]);
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  return null;
};

const matchCategoryFromHints = (
  categories: CategorySummary[],
  hints: string[],
  categoryName?: string | null,
): { id: string | null; name: string | null } => {
  if (categoryName) {
    const lower = categoryName.toLowerCase();
    const direct =
      categories.find((c) => c.name.toLowerCase() === lower) ||
      categories.find(
        (c) =>
          c.name.toLowerCase().includes(lower) ||
          lower.includes(c.name.toLowerCase()),
      );
    if (direct) return { id: direct.id, name: direct.name };
  }

  for (const hint of hints) {
    const found = categories.find((c) =>
      c.name.toLowerCase().includes(hint.toLowerCase()),
    );
    if (found) return { id: found.id, name: found.name };
  }
  return { id: null, name: categoryName ?? null };
};

/**
 * Synchronous deterministic expansion for SQL/array search filters.
 * Turns Bangla/Banglish queries (e.g. "AC thanda hocche na") into expanded
 * lowercase English keywords so Prisma `contains` queries match English DB rows.
 */
export const expandBilingualSearchTokens = (query?: string): string[] => {
  if (!query?.trim()) return [];
  const trimmed = query.trim();
  const tokens = new Set<string>([trimmed]);

  for (const word of trimmed.split(/[\s,.;!?]+/)) {
    const clean = word.trim();
    if (clean.length >= 2) tokens.add(clean);
  }

  for (const entry of LEXICON) {
    if (entry.patterns.some((p) => p.test(trimmed))) {
      entry.keywords.forEach((kw) => tokens.add(kw));
    }
  }

  const loc = extractLocationFromText(trimmed);
  if (loc) tokens.add(loc.name);

  return Array.from(tokens).slice(0, 12);
};

const deterministicNormalize = (
  query: string,
  categories: CategorySummary[] = [],
): BilingualNormalizedQuery => {
  const detectedLanguage = detectQueryLanguage(query);
  const loc = extractLocationFromText(query);
  const maxPriceBdt = extractMaxPriceFromText(query);

  const matchedEntries = LEXICON.filter((entry) =>
    entry.patterns.some((p) => p.test(query)),
  );
  const keywords = Array.from(
    new Set(matchedEntries.flatMap((e) => e.keywords)),
  );
  const hints = matchedEntries.flatMap((e) => e.categoryHints);
  const recommendedCategory = matchCategoryFromHints(categories, hints);

  const concepts = matchedEntries.map((e) => e.englishConcept);
  const normalizedEnglishQuery =
    keywords.length > 0
      ? keywords.slice(0, 4).join(" ")
      : loc
        ? loc.name
        : query.trim();

  let englishSummary = query.trim();
  if (concepts.length > 0) {
    englishSummary = `${concepts[0]}${loc ? ` in ${loc.name}` : ""}`;
  } else if (loc) {
    englishSummary = `Technician / service in ${loc.name}`;
  }

  return {
    detectedLanguage,
    originalQuery: query,
    normalizedEnglishQuery,
    englishSummary,
    keywords,
    recommendedCategory,
    extractedLocation: loc?.name ?? null,
    coordinates: loc?.coordinates ?? null,
    maxPriceBdt,
    usedAi: false,
  };
};

const stripJsonFences = (raw: string): string => {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) return fenceMatch[1].trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
};

const callGeminiJson = async <T>(prompt: string): Promise<T | null> => {
  const apiKey = config.ai.gemini_api_key;
  if (!apiKey) return null;

  const candidates = Array.from(
    new Set([
      "gemini-3.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
      config.ai.gemini_model || "gemini-flash-lite-latest",
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash",
      "gemini-2.0-flash",
    ]),
  );

  for (const model of candidates) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await axios.post(
        url,
        {
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: "application/json",
          },
        },
        { timeout: 20000 },
      );
      const text =
        res.data?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || "")
          .join("") || "";
      if (!text) continue;
      return JSON.parse(stripJsonFences(text)) as T;
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404 || status === 429 || status === 503 || status === 400) {
        continue;
      }
      return null;
    }
  }
  return null;
};

const normalizeCache = new Map<string, BilingualNormalizedQuery>();
const translationCache = new Map<string, BilingualTranslationResult>();

const fetchActiveCategories = async (): Promise<CategorySummary[]> => {
  return prisma.category.findMany({
    where: { status: true },
    select: { id: true, name: true, description: true },
    orderBy: { name: "asc" },
  });
};

export const normalizeSearchQuery = async (
  query: string,
): Promise<BilingualNormalizedQuery> => {
  const trimmed = query.trim();
  const cacheKey = trimmed.toLowerCase();
  const cached = normalizeCache.get(cacheKey);
  if (cached) return cached;

  const categories = await fetchActiveCategories();
  const baseline = deterministicNormalize(trimmed, categories);

  // Skip LLM latency for simple 1-word pure English queries without Bangla/Banglish markers
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (
    baseline.detectedLanguage === "en" &&
    wordCount <= 2 &&
    baseline.keywords.length > 0
  ) {
    normalizeCache.set(cacheKey, baseline);
    return baseline;
  }

  const categoryList = categories
    .map((c) => `- id: "${c.id}", name: "${c.name}"`)
    .join("\n");

  const aiParsed = await callGeminiJson<{
    detectedLanguage?: DetectedLanguage;
    normalizedEnglishQuery?: string;
    englishSummary?: string;
    keywords?: string[];
    categoryName?: string | null;
    extractedLocation?: string | null;
    maxPriceBdt?: number | null;
  }>(`You normalize Bangla, Banglish (Romanized Bangla), and English home-service search queries in Bangladesh for NearFix.

Query: "${trimmed}"

Available service categories:
${categoryList || "- Electrical, Plumbing, AC Repair, Appliance Repair, Carpentry, Painting, Cleaning"}

Return ONLY valid JSON:
{
  "detectedLanguage": "bn" | "banglish" | "en",
  "normalizedEnglishQuery": "concise English search query for matching service titles/skills (e.g. 'AC not cooling repair')",
  "englishSummary": "clear 1-line English meaning of what the user wants (e.g. 'AC is not cooling; need a technician in Dhanmondi')",
  "keywords": ["3-6 lowercase English search keywords"],
  "categoryName": "best matching category name from the list or null",
  "extractedLocation": "Bangladesh neighborhood/city name in English if mentioned (e.g. 'Dhanmondi'), or null",
  "maxPriceBdt": number or null
}`);

  if (!aiParsed) {
    normalizeCache.set(cacheKey, baseline);
    return baseline;
  }

  const locFromAi = aiParsed.extractedLocation
    ? extractLocationFromText(aiParsed.extractedLocation)
    : null;
  const finalLoc =
    aiParsed.extractedLocation?.trim() || baseline.extractedLocation;
  const finalCoords =
    locFromAi?.coordinates ??
    (baseline.extractedLocation ? baseline.coordinates : null);

  const mergedKeywords = Array.from(
    new Set([
      ...(Array.isArray(aiParsed.keywords)
        ? aiParsed.keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
        : []),
      ...baseline.keywords,
    ]),
  ).slice(0, 8);

  const matchedCat = matchCategoryFromHints(
    categories,
    mergedKeywords,
    aiParsed.categoryName,
  );

  const result: BilingualNormalizedQuery = {
    detectedLanguage:
      aiParsed.detectedLanguage || baseline.detectedLanguage,
    originalQuery: trimmed,
    normalizedEnglishQuery:
      aiParsed.normalizedEnglishQuery?.trim() || baseline.normalizedEnglishQuery,
    englishSummary: aiParsed.englishSummary?.trim() || baseline.englishSummary,
    keywords: mergedKeywords,
    recommendedCategory: matchedCat.id
      ? matchedCat
      : baseline.recommendedCategory,
    extractedLocation: finalLoc,
    coordinates: finalCoords,
    maxPriceBdt:
      typeof aiParsed.maxPriceBdt === "number" && aiParsed.maxPriceBdt > 0
        ? aiParsed.maxPriceBdt
        : baseline.maxPriceBdt,
    usedAi: true,
  };

  if (normalizeCache.size > 200) normalizeCache.clear();
  normalizeCache.set(cacheKey, result);
  return result;
};

export const assistJobRequestText = async (
  text: string,
): Promise<BilingualJobAssistResult> => {
  const trimmed = text.trim();
  const categories = await fetchActiveCategories();
  const baseline = deterministicNormalize(trimmed, categories);

  const categoryList = categories
    .map((c) => `- id: "${c.id}", name: "${c.name}"`)
    .join("\n");

  const aiParsed = await callGeminiJson<{
    detectedLanguage?: DetectedLanguage;
    title?: string;
    description?: string;
    banglaTranslation?: string;
    categoryId?: string | null;
    categoryName?: string | null;
    suggestedBudgetBdt?: number | null;
    extractedLocation?: string | null;
  }>(`You help customers in Bangladesh write a clear home-service Job Request from Bangla, Banglish, or rough English notes.

Customer note: "${trimmed}"

Available NearFix categories:
${categoryList || "- Electrical, Plumbing, AC Repair, Appliance Repair, Carpentry, Painting, Cleaning"}

Return ONLY valid JSON:
{
  "detectedLanguage": "bn" | "banglish" | "en",
  "title": "Clear concise English job title (max 70 chars)",
  "description": "Well-structured English job description covering symptoms, what technician should inspect, and location context if mentioned",
  "banglaTranslation": "Natural Bangla (বাংলা script) summary of the job request",
  "categoryId": "exact matching category id from the list above, or null",
  "categoryName": "exact matching category name from the list above, or null",
  "suggestedBudgetBdt": realistic integer budget in BDT (e.g. 1200),
  "extractedLocation": "Bangladesh area/city in English if mentioned (e.g. 'Dhanmondi, Dhaka'), or null"
}`);

  const fallbackMatch = LEXICON.find((entry) =>
    entry.patterns.some((p) => p.test(trimmed)),
  );

  if (!aiParsed) {
    return {
      detectedLanguage: baseline.detectedLanguage,
      title: baseline.englishSummary
        ? baseline.englishSummary.slice(0, 70)
        : trimmed.slice(0, 70),
      description: `${baseline.englishSummary}.\n\nCustomer note: ${trimmed}`,
      banglaTranslation:
        baseline.detectedLanguage === "bn" ? trimmed : "",
      categoryId: baseline.recommendedCategory.id,
      categoryName: baseline.recommendedCategory.name,
      suggestedBudgetBdt:
        baseline.maxPriceBdt || fallbackMatch?.defaultBudget || 1200,
      extractedLocation: baseline.coordinates?.label || baseline.extractedLocation,
      coordinates: baseline.coordinates,
      usedAi: false,
    };
  }

  const resolvedCat =
    categories.find((c) => c.id === aiParsed.categoryId) ||
    (aiParsed.categoryName
      ? categories.find(
          (c) =>
            c.name.toLowerCase() === aiParsed.categoryName!.toLowerCase(),
        )
      : undefined) ||
    (baseline.recommendedCategory.id
      ? categories.find((c) => c.id === baseline.recommendedCategory.id)
      : undefined);

  const locName =
    aiParsed.extractedLocation?.trim() ||
    baseline.coordinates?.label ||
    baseline.extractedLocation;
  const locMatch = locName ? extractLocationFromText(locName) : null;

  return {
    detectedLanguage: aiParsed.detectedLanguage || baseline.detectedLanguage,
    title: aiParsed.title?.trim() || baseline.englishSummary,
    description: aiParsed.description?.trim() || trimmed,
    banglaTranslation: aiParsed.banglaTranslation?.trim() || "",
    categoryId: resolvedCat?.id ?? baseline.recommendedCategory.id,
    categoryName: resolvedCat?.name ?? baseline.recommendedCategory.name,
    suggestedBudgetBdt:
      typeof aiParsed.suggestedBudgetBdt === "number" &&
      aiParsed.suggestedBudgetBdt > 0
        ? Math.round(aiParsed.suggestedBudgetBdt)
        : baseline.maxPriceBdt || fallbackMatch?.defaultBudget || 1200,
    extractedLocation: locName,
    coordinates: locMatch?.coordinates ?? baseline.coordinates,
    usedAi: true,
  };
};

export const translateTextOnDemand = async (params: {
  text: string;
  targetLanguage: TargetTranslationLanguage;
  context?: string;
}): Promise<BilingualTranslationResult> => {
  const trimmed = params.text.trim();
  const sourceLanguage = detectQueryLanguage(trimmed);
  const cacheKey = `${params.targetLanguage}:${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  const targetDesc =
    params.targetLanguage === "bn"
      ? "natural, clear Bengali (বাংলা script)"
      : params.targetLanguage === "banglish"
        ? "natural Romanized Bengali (Banglish)"
        : "clear, natural English";

  const aiParsed = await callGeminiJson<{
    sourceLanguage?: DetectedLanguage;
    translatedText?: string;
  }>(`You are a bilingual translator for NearFix (a home-repair marketplace in Bangladesh).
Translate the following ${params.context || "text"} into ${targetDesc}.
Preserve any prices (BDT/৳), brand names, and technical repair terms accurately.

Text:
"""
${trimmed}
"""

Return ONLY valid JSON:
{
  "sourceLanguage": "bn" | "banglish" | "en",
  "translatedText": "the translated text only"
}`);

  const translatedText =
    aiParsed?.translatedText?.trim() ||
    (params.targetLanguage === "en"
      ? deterministicNormalize(trimmed).englishSummary
      : trimmed);

  const result: BilingualTranslationResult = {
    sourceLanguage: aiParsed?.sourceLanguage || sourceLanguage,
    targetLanguage: params.targetLanguage,
    translatedText,
    usedAi: Boolean(aiParsed?.translatedText?.trim()),
  };

  if (translationCache.size > 300) translationCache.clear();
  translationCache.set(cacheKey, result);
  return result;
};
