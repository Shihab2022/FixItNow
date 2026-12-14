import axios from "axios";
import { ServicesTechniciansService } from "../servicesTechnicians/servicesTechnicians.service";
import { MapService } from "../map/map.service";
import { BookingsService } from "../bookings/bookings.services";
import { parseTimeToMinutes } from "../../utils/bookingTime";
import { expandBilingualSearchTokens } from "./bilingual.service";
import { retrieveKnowledgeDocs, RetrievedKnowledgeChunk } from "./rag.knowledge";

export interface CopilotServiceCard {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  imageUrl?: string | null;
  category: { id: string; name: string } | null;
  technician: {
    id: string;
    name: string;
    address: string | null;
    experience: number;
    completedJobs: number;
    hourlyRate: number | null;
    isAvailable: boolean;
  };
  freeSlots: Array<{ start: string; end: string; label: string }>;
  matchingSlots: Array<{ start: string; end: string; label: string }>;
  bookingUrl: string;
  technicianUrl: string;
}

export interface CopilotTechnicianCard {
  id: string;
  name: string;
  bio: string | null;
  address: string | null;
  imageUrl: string | null;
  experience: number;
  completedJobs: number;
  hourlyRate: number | null;
  rating: number;
  distanceKm: number | null;
  categories: Array<{ id: string; name: string }>;
  freeSlots: Array<{ start: string; end: string; label: string }>;
  matchingSlots: Array<{ start: string; end: string; label: string }>;
  profileUrl: string;
}

export interface CopilotSourceRef {
  id: string;
  title: string;
  sourceLabel: string;
  sourceRoute: string;
}

export interface CopilotExecutionContext {
  userLocation?: { latitude?: number; longitude?: number; address?: string };
  collectedServices: Map<string, CopilotServiceCard>;
  collectedTechnicians: Map<string, CopilotTechnicianCard>;
  collectedSources: Map<string, CopilotSourceRef>;
  toolsUsed: string[];
}

/** Well-known Bangladesh / Dhaka area coordinates for instant geocoding without extra latency */
const BD_AREA_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  mirpur: { lat: 23.8223, lng: 90.3654, label: "Mirpur, Dhaka" },
  "mirpur 1": { lat: 23.7956, lng: 90.3537, label: "Mirpur 1, Dhaka" },
  "mirpur 2": { lat: 23.8042, lng: 90.3612, label: "Mirpur 2, Dhaka" },
  "mirpur 10": { lat: 23.8069, lng: 90.3687, label: "Mirpur 10, Dhaka" },
  "mirpur 11": { lat: 23.8195, lng: 90.3658, label: "Mirpur 11, Dhaka" },
  "mirpur 12": { lat: 23.8286, lng: 90.3641, label: "Mirpur 12, Dhaka" },
  dhanmondi: { lat: 23.7461, lng: 90.3742, label: "Dhanmondi, Dhaka" },
  uttara: { lat: 23.8759, lng: 90.3795, label: "Uttara, Dhaka" },
  gulshan: { lat: 23.7925, lng: 90.4078, label: "Gulshan, Dhaka" },
  banani: { lat: 23.7937, lng: 90.4066, label: "Banani, Dhaka" },
  mohammadpur: { lat: 23.7662, lng: 90.3589, label: "Mohammadpur, Dhaka" },
  bashundhara: { lat: 23.8191, lng: 90.4526, label: "Bashundhara R/A, Dhaka" },
  badda: { lat: 23.7805, lng: 90.4267, label: "Badda, Dhaka" },
  rampura: { lat: 23.7615, lng: 90.4209, label: "Rampura, Dhaka" },
  motijheel: { lat: 23.733, lng: 90.4172, label: "Motijheel, Dhaka" },
  farmgate: { lat: 23.7561, lng: 90.3872, label: "Farmgate, Dhaka" },
  tejgaon: { lat: 23.7644, lng: 90.3988, label: "Tejgaon, Dhaka" },
  khilgaon: { lat: 23.7514, lng: 90.4256, label: "Khilgaon, Dhaka" },
  shahbagh: { lat: 23.7389, lng: 90.3955, label: "Shahbagh, Dhaka" },
  jatrabari: { lat: 23.7106, lng: 90.4349, label: "Jatrabari, Dhaka" },
  savar: { lat: 23.8583, lng: 90.2667, label: "Savar, Dhaka" },
  gazipur: { lat: 23.9999, lng: 90.4203, label: "Gazipur" },
  narayanganj: { lat: 23.6238, lng: 90.5, label: "Narayanganj" },
  dhaka: { lat: 23.8103, lng: 90.4125, label: "Dhaka" },
  chattogram: { lat: 22.3569, lng: 91.7832, label: "Chattogram" },
  chittagong: { lat: 22.3569, lng: 91.7832, label: "Chattogram" },
  sylhet: { lat: 24.8949, lng: 91.8687, label: "Sylhet" },
  rajshahi: { lat: 24.3745, lng: 88.6042, label: "Rajshahi" },
  khulna: { lat: 22.8456, lng: 89.5403, label: "Khulna" },
};

const formatTo12Hr = (time24: string): string => {
  const [hRaw, mRaw] = time24.split(":");
  const h = Number(hRaw ?? 0);
  const m = Number(mRaw ?? 0);
  const period = h >= 12 ? "PM" : "AM";
  const adjustedHours = h % 12 || 12;
  return `${adjustedHours.toString().padStart(2, "0")}:${m
    .toString()
    .padStart(2, "0")} ${period}`;
};

const formatSlotLabel = (slot: { start: string; end: string }): string =>
  `${formatTo12Hr(slot.start)} - ${formatTo12Hr(slot.end)}`;

const filterSlotsByTime = (
  slots: Array<{ start: string; end: string }>,
  afterTime?: string,
  beforeTime?: string,
) => {
  const formatted = slots
    .filter((s) => s?.start && s?.end)
    .map((s) => ({
      start: s.start,
      end: s.end,
      label: formatSlotLabel(s),
    }));

  if (!afterTime && !beforeTime) {
    return { freeSlots: formatted, matchingSlots: formatted };
  }

  const afterMin = afterTime ? parseTimeToMinutes(afterTime) : null;
  const beforeMin = beforeTime ? parseTimeToMinutes(beforeTime) : null;

  const matchingSlots = formatted.filter((slot) => {
    const startMin = parseTimeToMinutes(slot.start);
    const endMin = parseTimeToMinutes(slot.end);
    if (startMin === null || endMin === null) return false;
    // Matches if slot starts at/after afterTime OR overlaps past afterTime (e.g. 14:00-18:00 for "after 4 PM")
    if (afterMin !== null && endMin <= afterMin) return false;
    if (beforeMin !== null && startMin >= beforeMin) return false;
    return true;
  });

  // Sort exact starts >= afterTime before overlapping slots
  if (afterMin !== null) {
    matchingSlots.sort((a, b) => {
      const aExact = (parseTimeToMinutes(a.start) ?? 0) >= afterMin ? 0 : 1;
      const bExact = (parseTimeToMinutes(b.start) ?? 0) >= afterMin ? 0 : 1;
      return aExact - bExact;
    });
  }

  return { freeSlots: formatted, matchingSlots };
};

const resolveCategoryId = async (
  categoryNameOrId?: string,
): Promise<{ id: string; name: string } | null> => {
  if (!categoryNameOrId?.trim()) return null;
  const needle = categoryNameOrId.trim().toLowerCase();
  const categories = await ServicesTechniciansService.getAllCategories();

  const exactId = categories.find((c: any) => c.id === categoryNameOrId.trim());
  if (exactId) return { id: exactId.id, name: exactId.name };

  const exactName = categories.find(
    (c: any) => c.name.toLowerCase() === needle,
  );
  if (exactName) return { id: exactName.id, name: exactName.name };

  // Handle common role nouns and Bangla/Banglish terms -> category names
  const expanded = expandBilingualSearchTokens(needle);
  for (const term of expanded) {
    const t = term.toLowerCase();
    const stem = t.replace(/(ician|er|ing|s)$/i, "");
    const fuzzy = categories.find((c: any) => {
      const name = c.name.toLowerCase();
      return (
        name.includes(t) ||
        t.includes(name) ||
        (stem.length >= 3 && name.includes(stem))
      );
    });
    if (fuzzy) return { id: fuzzy.id, name: fuzzy.name };
  }
  return null;
};

const geocodeBangladeshArea = async (
  locationName?: string,
): Promise<{ latitude: number; longitude: number; label: string } | null> => {
  if (!locationName?.trim()) return null;
  const candidates = expandBilingualSearchTokens(locationName).map((t) =>
    t.toLowerCase(),
  );

  for (const key of candidates) {
    if (BD_AREA_COORDS[key]) {
      const hit = BD_AREA_COORDS[key]!;
      return { latitude: hit.lat, longitude: hit.lng, label: hit.label };
    }
    for (const [k, coords] of Object.entries(BD_AREA_COORDS)) {
      if (key.includes(k) || k.includes(key)) {
        return {
          latitude: coords.lat,
          longitude: coords.lng,
          label: coords.label,
        };
      }
    }
  }

  try {
    const res = await axios.get("https://nominatim.openstreetmap.org/search", {
      params: {
        q: `${locationName.trim()}, Bangladesh`,
        format: "json",
        limit: 1,
        countrycodes: "bd",
      },
      headers: {
        "User-Agent": "NearFix-Copilot/1.0 (support@nearfix.com)",
      },
      timeout: 5000,
    });
    const first = Array.isArray(res.data) ? res.data[0] : null;
    if (first?.lat && first?.lon) {
      return {
        latitude: Number(first.lat),
        longitude: Number(first.lon),
        label: first.display_name || locationName.trim(),
      };
    }
  } catch {
    // Geocoding is best-effort
  }
  return null;
};

const safeGetFreeSlots = async (
  technicianId: string,
  date?: string,
  afterTime?: string,
  beforeTime?: string,
) => {
  if (!date) {
    return { freeSlots: [], matchingSlots: [], checkedDate: null };
  }
  try {
    const rawSlots = await BookingsService.GetTechnicianAvailability(
      technicianId,
      date,
    );
    const { freeSlots, matchingSlots } = filterSlotsByTime(
      rawSlots || [],
      afterTime,
      beforeTime,
    );
    return { freeSlots, matchingSlots, checkedDate: date };
  } catch {
    return { freeSlots: [], matchingSlots: [], checkedDate: date };
  }
};

/** Gemini Function Calling tool declarations */
export const COPILOT_TOOL_DECLARATIONS = [
  {
    name: "list_categories",
    description:
      "List all active NearFix home-service categories (e.g., Electrical, Plumbing, AC Repair, Cleaning) with live service and technician counts.",
    parameters: {
      type: "OBJECT",
      properties: {},
    },
  },
  {
    name: "search_services_and_availability",
    description:
      "Search live NearFix services by keyword, category, location/area (e.g. Mirpur, Dhanmondi), maximum price in BDT, and optionally check real free time slots for a specific date (YYYY-MM-DD) and time window (e.g. afterTime '16:00' for after 4 PM).",
    parameters: {
      type: "OBJECT",
      properties: {
        query: {
          type: "STRING",
          description:
            "Search keyword for service title/description (e.g., 'electrician', 'wiring', 'AC repair', 'leak').",
        },
        categoryNameOrId: {
          type: "STRING",
          description:
            "Category name or ID (e.g., 'Electrical', 'Plumbing', 'AC Repair').",
        },
        location: {
          type: "STRING",
          description:
            "Area or city name in Bangladesh (e.g., 'Mirpur', 'Dhanmondi', 'Uttara', 'Dhaka').",
        },
        maxPrice: {
          type: "NUMBER",
          description: "Maximum price in BDT (Bangladeshi Taka).",
        },
        minPrice: {
          type: "NUMBER",
          description: "Minimum price in BDT.",
        },
        date: {
          type: "STRING",
          description:
            "Target date in YYYY-MM-DD format (Asia/Dhaka timezone) to check live unbooked time slots.",
        },
        afterTime: {
          type: "STRING",
          description:
            "24-hour HH:MM start threshold (e.g. '16:00' for after 4 PM).",
        },
        beforeTime: {
          type: "STRING",
          description: "24-hour HH:MM end threshold (e.g. '20:00').",
        },
      },
    },
  },
  {
    name: "search_nearby_technicians",
    description:
      "Find nearby technicians using Haversine GPS distance via map.service.ts, optionally filtered by area name (e.g., 'Mirpur'), category, keyword, max hourly rate, and free slots on a target date/time.",
    parameters: {
      type: "OBJECT",
      properties: {
        locationName: {
          type: "STRING",
          description:
            "Bangladesh neighborhood or city (e.g., 'Mirpur', 'Gulshan', 'Chattogram').",
        },
        latitude: {
          type: "NUMBER",
          description: "Latitude if known from user location.",
        },
        longitude: {
          type: "NUMBER",
          description: "Longitude if known from user location.",
        },
        radiusKm: {
          type: "NUMBER",
          description: "Search radius in km (default 10, max 100).",
        },
        categoryNameOrId: {
          type: "STRING",
          description: "Category name or ID to filter technicians.",
        },
        query: {
          type: "STRING",
          description: "Keyword for technician name, bio, or skills.",
        },
        maxHourlyRate: {
          type: "NUMBER",
          description: "Maximum hourly rate in BDT.",
        },
        date: {
          type: "STRING",
          description:
            "Optional YYYY-MM-DD date to check live free booking slots (when omitted, checks who is available right now).",
        },
        afterTime: {
          type: "STRING",
          description: "Optional 24-hour HH:MM threshold (e.g. '16:00').",
        },
      },
    },
  },
  {
    name: "get_technician_free_slots",
    description:
      "Check a specific technician's live free, unbooked time slots on a given YYYY-MM-DD date via bookings.services.ts.",
    parameters: {
      type: "OBJECT",
      properties: {
        technicianId: {
          type: "STRING",
          description: "The TechnicianProfile ID.",
        },
        date: {
          type: "STRING",
          description: "Target date in YYYY-MM-DD format.",
        },
        afterTime: {
          type: "STRING",
          description: "Optional 24-hour HH:MM filter (e.g. '16:00').",
        },
      },
      required: ["technicianId", "date"],
    },
  },
  {
    name: "search_support_and_policy_docs",
    description:
      "Retrieve official NearFix FAQ, Terms of Service, Privacy Policy, Help & Support, auto-cancellation, 2-hour cancellation window, and SSLCOMMERZ refund documentation via RAG.",
    parameters: {
      type: "OBJECT",
      properties: {
        query: {
          type: "STRING",
          description:
            "The user's policy, cancellation, payment, refund, or support question.",
        },
      },
      required: ["query"],
    },
  },
];

export const executeCopilotTool = async (
  name: string,
  args: Record<string, any> = {},
  ctx: CopilotExecutionContext,
): Promise<Record<string, any>> => {
  ctx.toolsUsed.push(name);

  if (name === "list_categories") {
    const categories = await ServicesTechniciansService.getAllCategories();
    return {
      total: categories.length,
      categories: categories
        .filter((c: any) => c.status !== false)
        .map((c: any) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          servicesCount: c._count?.services ?? 0,
          techniciansCount: c.techniciansCount ?? 0,
        })),
    };
  }

  if (name === "search_services_and_availability") {
    const resolvedCategory = await resolveCategoryId(args.categoryNameOrId);
    const queryStr =
      typeof args.query === "string" ? args.query.trim() : undefined;
    const locationStr =
      typeof args.location === "string" ? args.location.trim() : undefined;
    const maxPrice =
      typeof args.maxPrice === "number" ? args.maxPrice : undefined;
    const minPrice =
      typeof args.minPrice === "number" ? args.minPrice : undefined;
    const date = typeof args.date === "string" ? args.date.trim() : undefined;
    const afterTime =
      typeof args.afterTime === "string" ? args.afterTime.trim() : undefined;
    const beforeTime =
      typeof args.beforeTime === "string" ? args.beforeTime.trim() : undefined;

    // 1. Primary query using ServicesTechniciansService.getAllServices
    let res = await ServicesTechniciansService.getAllServices({
      status: "true",
      categoryId: resolvedCategory?.id,
      searchTerm: resolvedCategory ? undefined : queryStr,
      location: locationStr,
      minPrice,
      maxPrice,
      limit: 20,
      sortBy: "price",
      sortOrder: "asc",
    });

    let rawServices: any[] = res?.data || [];

    // 2. Fallback: if location on service.location returned 0, widen location and check technician address too
    if (rawServices.length === 0 && locationStr) {
      const widened = await ServicesTechniciansService.getAllServices({
        status: "true",
        categoryId: resolvedCategory?.id,
        searchTerm: resolvedCategory ? undefined : queryStr,
        minPrice,
        maxPrice,
        limit: 30,
        sortBy: "price",
        sortOrder: "asc",
      });
      const needle = locationStr.toLowerCase();
      const addressMatched = (widened?.data || []).filter(
        (s: any) =>
          s.location?.toLowerCase().includes(needle) ||
          s.technician?.user?.address?.toLowerCase().includes(needle),
      );
      rawServices = addressMatched;
    }

    // 3. Fallback: if category + searchTerm was too narrow or query was general, search with searchTerm across all categories
    if (rawServices.length === 0 && queryStr && resolvedCategory) {
      const keywordRes = await ServicesTechniciansService.getAllServices({
        status: "true",
        searchTerm: queryStr,
        location: locationStr,
        minPrice,
        maxPrice,
        limit: 15,
        sortBy: "price",
        sortOrder: "asc",
      });
      rawServices = keywordRes?.data || [];
    }

    // Also narrow by queryStr if both category and specific keyword were provided and > 0 results
    if (rawServices.length > 0 && queryStr && resolvedCategory) {
      const qLower = queryStr.toLowerCase();
      const catLower = resolvedCategory.name.toLowerCase();
      if (!catLower.includes(qLower) && !qLower.includes(catLower)) {
        const refined = rawServices.filter(
          (s: any) =>
            s.title?.toLowerCase().includes(qLower) ||
            s.description?.toLowerCase().includes(qLower),
        );
        if (refined.length > 0) rawServices = refined;
      }
    }

    // Enrich top results with live slot availability via BookingsService
    const slotCache = new Map<
      string,
      Awaited<ReturnType<typeof safeGetFreeSlots>>
    >();

    const enriched: CopilotServiceCard[] = [];
    for (const s of rawServices.slice(0, 10)) {
      let slotInfo = slotCache.get(s.technicianId);
      if (!slotInfo) {
        slotInfo = await safeGetFreeSlots(
          s.technicianId,
          date,
          afterTime,
          beforeTime,
        );
        slotCache.set(s.technicianId, slotInfo);
      }

      const card: CopilotServiceCard = {
        id: s.id,
        title: s.title,
        description: s.description,
        price: s.price,
        location: s.location,
        imageUrl: s.imageUrl ?? null,
        category: s.category ?? null,
        technician: {
          id: s.technician?.id || s.technicianId,
          name: s.technician?.user?.name || "NearFix Technician",
          address: s.technician?.user?.address ?? null,
          experience: s.technician?.experience ?? 0,
          completedJobs: s.technician?.completedJobs ?? 0,
          hourlyRate: s.technician?.hourlyRate ?? null,
          isAvailable: Boolean(s.technician?.isAvailable),
        },
        freeSlots: slotInfo.freeSlots,
        matchingSlots: slotInfo.matchingSlots,
        bookingUrl: `/booking/${s.id}`,
        technicianUrl: `/technicians/${s.technician?.id || s.technicianId}`,
      };
      enriched.push(card);
    }

    // If a date/time filter was requested, prioritize services whose technician has matching free slots
    const sorted = date
      ? [...enriched].sort((a, b) => {
          const aHas = a.matchingSlots.length > 0 ? 0 : 1;
          const bHas = b.matchingSlots.length > 0 ? 0 : 1;
          if (aHas !== bHas) return aHas - bHas;
          return a.price - b.price;
        })
      : enriched;

    const topCards = sorted.slice(0, 5);
    topCards.forEach((card) => ctx.collectedServices.set(card.id, card));

    return {
      totalFound: sorted.length,
      appliedFilters: {
        category: resolvedCategory?.name ?? null,
        query: queryStr ?? null,
        location: locationStr ?? null,
        maxPrice: maxPrice ?? null,
        date: date ?? null,
        afterTime: afterTime ?? null,
      },
      services: topCards.map((c) => ({
        id: c.id,
        title: c.title,
        priceBdt: c.price,
        location: c.location,
        category: c.category?.name ?? null,
        technicianId: c.technician.id,
        technicianName: c.technician.name,
        technicianAddress: c.technician.address,
        experienceYears: c.technician.experience,
        completedJobs: c.technician.completedJobs,
        matchingSlots: c.matchingSlots.map((sl) => sl.label),
        allFreeSlotsOnDate: c.freeSlots.map((sl) => sl.label),
        bookingUrl: c.bookingUrl,
      })),
    };
  }

  if (name === "search_nearby_technicians") {
    let lat = typeof args.latitude === "number" ? args.latitude : undefined;
    let lng = typeof args.longitude === "number" ? args.longitude : undefined;
    let resolvedAreaLabel: string | null = null;

    if ((lat === undefined || lng === undefined) && args.locationName) {
      const geo = await geocodeBangladeshArea(args.locationName);
      if (geo) {
        lat = geo.latitude;
        lng = geo.longitude;
        resolvedAreaLabel = geo.label;
      }
    }

    if (
      (lat === undefined || lng === undefined) &&
      ctx.userLocation?.latitude !== undefined &&
      ctx.userLocation?.longitude !== undefined
    ) {
      lat = ctx.userLocation.latitude;
      lng = ctx.userLocation.longitude;
      resolvedAreaLabel = ctx.userLocation.address || "Your location";
    }

    const resolvedCategory = await resolveCategoryId(args.categoryNameOrId);
    const date = typeof args.date === "string" ? args.date.trim() : undefined;
    const afterTime =
      typeof args.afterTime === "string" ? args.afterTime.trim() : undefined;
    const maxHourlyRate =
      typeof args.maxHourlyRate === "number" ? args.maxHourlyRate : undefined;

    let techRows: any[] = [];
    if (lat !== undefined && lng !== undefined) {
      const mapRes = await MapService.listNearbyTechnicians({
        latitude: lat,
        longitude: lng,
        radiusKm: typeof args.radiusKm === "number" ? args.radiusKm : 12,
        categoryId: resolvedCategory?.id,
        q:
          resolvedCategory
            ? undefined
            : typeof args.query === "string"
              ? args.query.trim()
              : undefined,
        onlyAvailableNow: !date,
      });
      techRows = mapRes?.data || [];
    } else {
      // No coordinates could be resolved — fallback to ServicesTechniciansService.getAllTechnicians
      const techRes = await ServicesTechniciansService.getAllTechnicians({
        available: "true",
        status: "true",
        categoryId: resolvedCategory?.id,
        searchTerm:
          resolvedCategory
            ? undefined
            : typeof args.query === "string"
              ? args.query.trim()
              : undefined,
        maxRate: maxHourlyRate,
        limit: 10,
      });
      techRows = techRes?.data || [];
    }

    if (maxHourlyRate !== undefined) {
      techRows = techRows.filter(
        (t) => t.hourlyRate == null || t.hourlyRate <= maxHourlyRate,
      );
    }

    const cards: CopilotTechnicianCard[] = [];
    for (const t of techRows.slice(0, 8)) {
      const slotInfo = await safeGetFreeSlots(t.id, date, afterTime);
      const card: CopilotTechnicianCard = {
        id: t.id,
        name: t.user?.name || "Technician",
        bio: t.bio ?? null,
        address: t.user?.address ?? null,
        imageUrl: t.imageUrl || t.user?.imageUrl || null,
        experience: t.experience ?? 0,
        completedJobs: t.completedJobs ?? 0,
        hourlyRate: t.hourlyRate ?? null,
        rating: t.rating ?? 5,
        distanceKm: typeof t.distanceKm === "number" ? t.distanceKm : null,
        categories: Array.isArray(t.categories) ? t.categories : [],
        freeSlots: slotInfo.freeSlots,
        matchingSlots: slotInfo.matchingSlots,
        profileUrl: `/technicians/${t.id}`,
      };
      cards.push(card);
    }

    const sorted = date
      ? [...cards].sort((a, b) => {
          const aHas = a.matchingSlots.length > 0 ? 0 : 1;
          const bHas = b.matchingSlots.length > 0 ? 0 : 1;
          if (aHas !== bHas) return aHas - bHas;
          return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
        })
      : cards;

    const topTechs = sorted.slice(0, 5);
    topTechs.forEach((t) => ctx.collectedTechnicians.set(t.id, t));

    return {
      resolvedArea: resolvedAreaLabel,
      totalFound: sorted.length,
      technicians: topTechs.map((t) => ({
        id: t.id,
        name: t.name,
        address: t.address,
        distanceKm: t.distanceKm,
        hourlyRateBdt: t.hourlyRate,
        rating: t.rating,
        experienceYears: t.experience,
        completedJobs: t.completedJobs,
        categories: t.categories.map((c) => c.name),
        matchingSlots: t.matchingSlots.map((s) => s.label),
        allFreeSlotsOnDate: t.freeSlots.map((s) => s.label),
        profileUrl: t.profileUrl,
      })),
    };
  }

  if (name === "get_technician_free_slots") {
    const technicianId = String(args.technicianId || "").trim();
    const date = String(args.date || "").trim();
    const afterTime =
      typeof args.afterTime === "string" ? args.afterTime.trim() : undefined;

    if (!technicianId || !date) {
      return { error: "technicianId and date (YYYY-MM-DD) are required." };
    }

    const [profile, slotInfo] = await Promise.all([
      ServicesTechniciansService.getTechnicianProfile(technicianId),
      safeGetFreeSlots(technicianId, date, afterTime),
    ]);

    if (!profile) {
      return { error: "Technician not found." };
    }

    return {
      technicianId: profile.id,
      technicianName: profile.user?.name,
      date,
      isAvailable: profile.isAvailable,
      matchingSlots: slotInfo.matchingSlots.map((s) => s.label),
      allFreeSlots: slotInfo.freeSlots.map((s) => s.label),
    };
  }

  if (name === "search_support_and_policy_docs") {
    const query = String(args.query || "").trim();
    const chunks: RetrievedKnowledgeChunk[] = retrieveKnowledgeDocs(query, 4);
    chunks.forEach((c) => {
      ctx.collectedSources.set(c.id, {
        id: c.id,
        title: c.title,
        sourceLabel: c.sourceLabel,
        sourceRoute: c.sourceRoute,
      });
    });
    return {
      query,
      retrievedDocs: chunks.map((c) => ({
        title: c.title,
        category: c.category,
        sourceLabel: c.sourceLabel,
        sourceRoute: c.sourceRoute,
        relevanceScore: c.score,
        content: c.content,
      })),
    };
  }

  return { error: `Unknown tool: ${name}` };
};
