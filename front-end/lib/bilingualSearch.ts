import type { BilingualNormalizedQuery, DetectedLanguage } from "@/service/ai";

const BANGLA_SCRIPT_RE = /[\u0980-\u09FF]/;
const BANGLISH_MARKER_RE =
  /\b(hocche|hoche|lagbe|lagbo|chai|dorkar|korbe|korbo|kortese|korte|kaj|kaaj|mistri|mistiri|thanda|gorom|garam|pani|paani|pipe|fete|fata|pore|porche|porse|nosto|nasto|bhanga|bhenge|chalu|bondho|bati|pankha|bijli|bidyut|dorja|janala|tala|chabi|rong|deyal|porishkar|saf|dhoa|kothay|kache|ekhane|ajke|aj|kal|kalke|bikal|sokal|raat|rat|taka|tk|te|er|ta|na|amar|amader|bashay|basay|ghore|rannaghor|bathroom|gosolkhana)\b/i;

const CLIENT_LEXICON: Array<{
  patterns: RegExp[];
  keywords: string[];
}> = [
  {
    patterns: [/\bac\b/i, /এসি/i, /thanda/i, /ঠান্ডা/i, /cool/i, /garam batash/i],
    keywords: ["ac", "air conditioner", "cooling", "ac repair", "hvac"],
  },
  {
    patterns: [
      /pani/i,
      /paani/i,
      /পানি/i,
      /pipe/i,
      /পাইপ/i,
      /sink/i,
      /সিঙ্ক/i,
      /\bkol\b/i,
      /কল/i,
      /porche|porse|pore/i,
      /পড়ছে|পড়ছে/i,
      /bathroom|commode|toilet|tanki/i,
    ],
    keywords: ["plumbing", "plumber", "pipe", "leak", "water", "sink", "tap"],
  },
  {
    patterns: [
      /electric/i,
      /ইলেকট্রিশিয়ান|বিদ্যুৎ|কারেন্ট/i,
      /bijli|bidyut|current/i,
      /switch|socket|fan|pankha|ফ্যান|পাখা|light|bati|লাইট|বাতি|wiring|tar|তার/i,
    ],
    keywords: ["electrical", "electrician", "wiring", "switch", "fan", "light"],
  },
  {
    patterns: [/fridge|ফ্রিজ|refrigerator|washing machine|oven|geyser|tv/i],
    keywords: ["appliance", "fridge", "refrigerator", "repair"],
  },
  {
    patterns: [/dorja|দরজা|janala|জানালা|tala|তালা|lock|door|furniture|kath|কাঠ/i],
    keywords: ["carpentry", "carpenter", "door", "lock", "furniture", "wood"],
  },
  {
    patterns: [/rong|রং|রঙ|paint|deyal|দেয়াল|দেয়াল|wall|damp|crack/i],
    keywords: ["painting", "painter", "wall", "paint", "damp"],
  },
  {
    patterns: [/porishkar|পরিষ্কার|saf|সাফ|clean|wash|ধোয়া/i],
    keywords: ["cleaning", "cleaner", "deep clean", "wash"],
  },
];

const CLIENT_LOCATIONS: Array<{ patterns: RegExp[]; name: string }> = [
  { patterns: [/dhanmondi|ধানমন্ডি/i], name: "dhanmondi" },
  { patterns: [/mirpur|মিরপুর/i], name: "mirpur" },
  { patterns: [/uttara|উত্তরা/i], name: "uttara" },
  { patterns: [/gulshan|গুলশান/i], name: "gulshan" },
  { patterns: [/banani|বনানী/i], name: "banani" },
  { patterns: [/mohammadpur|মোহাম্মদপুর/i], name: "mohammadpur" },
  { patterns: [/bashundhara|বসুন্ধরা/i], name: "bashundhara" },
  { patterns: [/badda|বাড্ডা/i], name: "badda" },
  { patterns: [/rampura|রামপুরা/i], name: "rampura" },
  { patterns: [/motijheel|মতিঝিল/i], name: "motijheel" },
  { patterns: [/farmgate|ফার্মগেট/i], name: "farmgate" },
  { patterns: [/savar|সাভার/i], name: "savar" },
  { patterns: [/gazipur|গাজীপুর/i], name: "gazipur" },
  { patterns: [/chattogram|chittagong|চট্টগ্রাম/i], name: "chattogram" },
  { patterns: [/sylhet|সিলেট/i], name: "sylhet" },
  { patterns: [/dhaka|ঢাকা/i], name: "dhaka" },
];

export const detectBilingualLanguageClient = (
  text: string,
): DetectedLanguage => {
  const trimmed = text.trim();
  if (!trimmed) return "en";
  if (BANGLA_SCRIPT_RE.test(trimmed)) return "bn";
  if (BANGLISH_MARKER_RE.test(trimmed)) return "banglish";
  return "en";
};

export const isLikelyBilingualOrNaturalQuery = (text: string): boolean => {
  const trimmed = text.trim();
  if (!trimmed) return false;
  const lang = detectBilingualLanguageClient(trimmed);
  if (lang !== "en") return true;
  // Multi-word natural language queries (e.g. "ac not cooling in dhanmondi")
  return trimmed.split(/\s+/).length >= 3;
};

export const expandBilingualQueryLocal = (query: string): {
  keywords: string[];
  location: string | null;
} => {
  const trimmed = query.trim();
  if (!trimmed) return { keywords: [], location: null };

  const keywords = new Set<string>();
  for (const entry of CLIENT_LEXICON) {
    if (entry.patterns.some((p) => p.test(trimmed))) {
      entry.keywords.forEach((k) => keywords.add(k));
    }
  }

  let location: string | null = null;
  for (const loc of CLIENT_LOCATIONS) {
    if (loc.patterns.some((p) => p.test(trimmed))) {
      location = loc.name;
      break;
    }
  }

  return { keywords: Array.from(keywords), location };
};

/**
 * Matches a candidate item's searchable fields against either direct text
 * OR normalized Bangla/Banglish keywords + extracted location.
 */
export const matchesBilingualSearch = (
  query: string,
  fields: Array<string | null | undefined>,
  aiNormalized?: BilingualNormalizedQuery | null,
): boolean => {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  const haystack = fields
    .filter((f): f is string => typeof f === "string" && f.length > 0)
    .join(" ")
    .toLowerCase();

  if (haystack.includes(trimmed)) return true;

  const local = expandBilingualQueryLocal(query);
  const allKeywords = Array.from(
    new Set([
      ...(aiNormalized?.keywords || []).map((k) => k.toLowerCase()),
      ...local.keywords,
    ]),
  );
  const extractedLocation = (
    aiNormalized?.extractedLocation ||
    local.location ||
    ""
  ).toLowerCase();

  const keywordMatched =
    allKeywords.length > 0 &&
    allKeywords.some((kw) => haystack.includes(kw));

  const locationMatched =
    !extractedLocation || haystack.includes(extractedLocation);

  if (keywordMatched && locationMatched) return true;
  if (keywordMatched && !extractedLocation) return true;
  if (allKeywords.length === 0 && extractedLocation && locationMatched) {
    return true;
  }

  // Partial word fallback if user typed multi-word English query
  const plainTokens = trimmed
    .split(/[\s,.;!?]+/)
    .filter(
      (t) =>
        t.length >= 3 &&
        ![
          "need",
          "want",
          "lagbe",
          "hocche",
          "technician",
          "for",
          "the",
          "and",
          "near",
        ].includes(t),
    );
  if (plainTokens.length > 0 && plainTokens.some((t) => haystack.includes(t))) {
    return true;
  }

  return false;
};
