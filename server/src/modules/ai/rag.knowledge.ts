export interface KnowledgeDoc {
  id: string;
  title: string;
  category: "FAQ" | "TERMS" | "SUPPORT" | "PRIVACY" | "BOOKING_POLICY" | "PAYMENTS";
  sourceLabel: string;
  sourceRoute: string;
  keywords: string[];
  content: string;
}

export interface RetrievedKnowledgeChunk {
  id: string;
  title: string;
  category: KnowledgeDoc["category"];
  sourceLabel: string;
  sourceRoute: string;
  score: number;
  content: string;
}

/**
 * Curated RAG knowledge corpus grounded directly in NearFix's Terms of Service,
 * Help & Support, Privacy Policy, FAQ, booking cancellation logic, payment deadlines,
 * and cron reminder rules.
 */
const KNOWLEDGE_DOCS: KnowledgeDoc[] = [
  {
    id: "auto-cancellation-payment-window",
    title: "Auto-Cancellation & 1-Hour Payment Window",
    category: "BOOKING_POLICY",
    sourceLabel: "Terms of Service & Help Support",
    sourceRoute: "/terms",
    keywords: [
      "auto",
      "cancel",
      "cancellation",
      "autocancel",
      "auto-cancel",
      "unpaid",
      "expire",
      "deadline",
      "timeout",
      "1 hour",
      "60 minutes",
      "10 minutes",
      "reminder",
      "payment link",
    ],
    content:
      "Unpaid bookings must be paid within 1 hour (60 minutes) of creation, or they are automatically cancelled by the system so the technician's time slot is freed. Approximately 10 minutes before the 1-hour deadline (around 50 minutes after booking creation), NearFix sends a last-chance payment reminder email containing the booking details and payment link. Once 60 minutes pass without payment completion (while status is REQUESTED or ACCEPTED and paymentStatus is PENDING), the booking status changes to CANCELLED with reason: 'Automatically cancelled — payment was not completed within 1 hour of creating the booking.'",
  },
  {
    id: "manual-cancellation-2h-window",
    title: "Customer & Technician Cancellation Window (2-Hour Rule)",
    category: "BOOKING_POLICY",
    sourceLabel: "Terms of Service & Booking Rules",
    sourceRoute: "/terms",
    keywords: [
      "cancel",
      "cancellation",
      "reschedule",
      "2 hours",
      "two hours",
      "before",
      "window",
      "dashboard",
      "in progress",
      "cutoff",
    ],
    content:
      "Either the customer or the technician may cancel a booking up to 2 hours before the scheduled start time (for example, a 4:00 PM booking can be cancelled until 2:00 PM, based on Asia/Dhaka time). Cancellations within 2 hours of the scheduled start time are not permitted via the dashboard. Bookings that are already IN_PROGRESS, COMPLETED, DECLINED, or CANCELLED also cannot be cancelled online—customers with urgent in-progress issues should contact support.",
  },
  {
    id: "refund-policy-sslcommerz",
    title: "Payments & Refund Policy (SSLCOMMERZ)",
    category: "PAYMENTS",
    sourceLabel: "Terms of Service & Privacy Policy",
    sourceRoute: "/terms",
    keywords: [
      "refund",
      "money back",
      "return",
      "sslcommerz",
      "payment",
      "paid",
      "card",
      "bkash",
      "nagad",
      "receipt",
      "pdf",
      "invoice",
      "transaction",
      "escrow",
      "dispute",
    ],
    content:
      "All online payments are processed securely in Bangladeshi Taka (BDT) through SSLCOMMERZ (supporting cards, mobile banking, and net banking). NearFix never sees or stores card details—only transaction IDs, amounts, and payment statuses are stored for receipts. A PDF invoice/receipt is automatically attached to confirmation emails and can be downloaded from your booking page. For valid cancellations of already-paid bookings (or payment disputes), refunds are handled directly through NearFix Support—email support@nearfix.com or call +880 1700-000000 with your booking ID and transaction ID.",
  },
  {
    id: "how-booking-works",
    title: "How Booking & Scheduling Works",
    category: "FAQ",
    sourceLabel: "FAQ & About NearFix",
    sourceRoute: "/about",
    keywords: [
      "how",
      "book",
      "booking",
      "schedule",
      "slot",
      "time slot",
      "availability",
      "status",
      "lifecycle",
      "requested",
      "accepted",
      "completed",
    ],
    content:
      "To book a service on NearFix: (1) Browse services on /services or find nearby technicians on /map. (2) Open a service (/booking/[id]), pick a scheduled date and a free time slot (NearFix automatically hides already-booked slots and past slots for today), enter your address and optional notes, and submit. (3) Complete payment via SSLCOMMERZ within 1 hour to lock the booking. Booking lifecycle statuses flow from REQUESTED -> ACCEPTED -> PAID -> IN_PROGRESS -> COMPLETED (or DECLINED / CANCELLED). After completion, you can leave a 1-5 star review and download your PDF receipt.",
  },
  {
    id: "email-reminders-notifications",
    title: "Email Notifications & Reminders",
    category: "SUPPORT",
    sourceLabel: "Help & Support",
    sourceRoute: "/support",
    keywords: [
      "email",
      "notification",
      "reminder",
      "24 hour",
      "2 hour",
      "review",
      "receipt",
      "pdf",
      "confirmation",
    ],
    content:
      "NearFix sends automated transactional emails with PDF booking/payment receipts for booking creation, acceptance, decline (with reason), cancellation, start, completion, and payment success/failure. Scheduled reminders are also sent automatically: a payment deadline warning ~10 minutes before the 1-hour auto-cancel cutoff, 24-hour and 2-hour reminders before the scheduled appointment, stale-request reminders to technicians every 12 hours, and a review reminder 24 hours after job completion.",
  },
  {
    id: "technician-verification-ratings",
    title: "Technician Verification, Ratings & Conduct",
    category: "FAQ",
    sourceLabel: "FAQ & Terms of Service",
    sourceRoute: "/terms",
    keywords: [
      "verify",
      "verified",
      "technician",
      "trust",
      "rating",
      "review",
      "safe",
      "background",
      "ban",
      "conduct",
      "fraud",
    ],
    content:
      "Technicians on NearFix maintain profiles with experience, completed jobs, skills, hourly rates, and weekly availability schedules. Every completed booking allows a verified customer to leave one 1-5 star rating and comment, which rolls into the technician's public rating. Technicians are required to keep availability accurate, honour confirmed bookings, and only mark jobs completed after payment and work completion. Accounts engaging in fraud, abuse, or harassment may be suspended or banned by administrators.",
  },
  {
    id: "nearby-map-and-job-requests",
    title: "Interactive Map Search & Custom Job Requests",
    category: "SUPPORT",
    sourceLabel: "About & Map Guide",
    sourceRoute: "/map",
    keywords: [
      "map",
      "nearby",
      "distance",
      "location",
      "gps",
      "radius",
      "task",
      "job request",
      "custom",
      "budget",
      "apply",
      "diagnose",
      "photo",
    ],
    content:
      "Logged-in users can open /map to discover nearby available technicians sorted nearest-first using Haversine GPS distance (default 10 km radius, adjustable up to 500 km, with category and keyword filters). If you don't see an exact service listing, customers can post an open Job Request (task) with title, description, budget in BDT, and location on /dashboard/customer/tasks—nearby technicians apply with cover messages and you accept the best fit. You can also use /diagnose (Snap & Diagnose) to upload 1-3 photos of a home issue for an AI root-cause summary, safety alerts, and BDT price estimate.",
  },
  {
    id: "privacy-data-handling",
    title: "Privacy & Location Data Usage",
    category: "PRIVACY",
    sourceLabel: "Privacy Policy",
    sourceRoute: "/privacy",
    keywords: [
      "privacy",
      "data",
      "location",
      "gps",
      "share",
      "phone",
      "email",
      "delete",
      "account",
      "retention",
    ],
    content:
      "NearFix collects registration details (name, email, phone), saved addresses and GPS coordinates (used solely to power nearest-technician map matching), and booking/payment transaction records. Contact details are shared only between the customer and the technician assigned to a booking so the service can be performed; personal data is never sold to third parties. Booking, payment, and review records are retained for accounting and dispute resolution. Users may request account deletion via support@nearfix.com.",
  },
  {
    id: "support-contact-hours",
    title: "Customer Support Contact & Hours",
    category: "SUPPORT",
    sourceLabel: "Help & Support",
    sourceRoute: "/support",
    keywords: [
      "support",
      "contact",
      "help",
      "email",
      "phone",
      "call",
      "hours",
      "dhaka",
      "chattogram",
      "sylhet",
      "bangladesh",
      "emergency",
    ],
    content:
      "NearFix Support is reachable by email at support@nearfix.com (typical response within 24 hours) or by phone at +880 1700-000000 during Support Hours: Saturday to Thursday, 9:00 AM – 8:00 PM (Bangladesh Standard Time). Emergency booking and safety issues are prioritized. NearFix operates nationwide across Bangladesh including Dhaka, Chattogram, Sylhet, and surrounding areas.",
  },
];

const SYNONYM_MAP: Record<string, string[]> = {
  refund: ["money", "back", "return", "reimburse", "paid", "sslcommerz", "dispute"],
  autocancel: ["auto", "cancel", "cancellation", "expire", "unpaid", "timeout", "hour"],
  cancel: ["cancellation", "abort", "stop", "reschedule", "window"],
  pay: ["payment", "paid", "sslcommerz", "bkash", "nagad", "card", "receipt", "invoice"],
  book: ["booking", "schedule", "slot", "appointment", "reserve"],
  technician: ["worker", "provider", "electrician", "plumber", "verified", "rating"],
  support: ["help", "contact", "phone", "email", "hours"],
  privacy: ["data", "gps", "location", "delete", "account"],
};

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

/**
 * Retrieve the top-K most relevant NearFix policy/FAQ/support documents for a query
 * using TF-weighted lexical + synonym + title/keyword phrase scoring.
 */
export const retrieveKnowledgeDocs = (
  query: string,
  topK = 3,
): RetrievedKnowledgeChunk[] => {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const baseTokens = tokenize(cleanQuery);
  const expandedTokens = new Set<string>(baseTokens);
  for (const tok of baseTokens) {
    const syns = SYNONYM_MAP[tok];
    if (syns) syns.forEach((s) => expandedTokens.add(s));
    if (tok.includes("auto") && cleanQuery.includes("cancel")) {
      expandedTokens.add("autocancel");
      expandedTokens.add("unpaid");
      expandedTokens.add("60");
    }
  }

  const scored = KNOWLEDGE_DOCS.map((doc) => {
    const titleLower = doc.title.toLowerCase();
    const contentLower = doc.content.toLowerCase();
    const keywordSet = new Set(doc.keywords.map((k) => k.toLowerCase()));

    let score = 0;
    for (const token of expandedTokens) {
      const isOriginal = baseTokens.includes(token);
      const weight = isOriginal ? 1.0 : 0.45;

      if (titleLower.includes(token)) score += 3.2 * weight;
      if (keywordSet.has(token)) score += 2.6 * weight;
      if (contentLower.includes(token)) {
        // Count occurrences up to 3 for term frequency boost
        const matches = contentLower.split(token).length - 1;
        score += Math.min(matches, 3) * 1.1 * weight;
      }
    }

    // Phrase bonuses for multi-word intents
    for (const kw of doc.keywords) {
      if (kw.includes(" ") && cleanQuery.includes(kw)) {
        score += 4.5;
      }
    }

    return {
      id: doc.id,
      title: doc.title,
      category: doc.category,
      sourceLabel: doc.sourceLabel,
      sourceRoute: doc.sourceRoute,
      score: Number(score.toFixed(2)),
      content: doc.content,
    };
  })
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    // Fallback to general support & booking overview if query is vague
    return KNOWLEDGE_DOCS.filter((d) =>
      ["how-booking-works", "support-contact-hours"].includes(d.id),
    ).map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      sourceLabel: d.sourceLabel,
      sourceRoute: d.sourceRoute,
      score: 0.5,
      content: d.content,
    }));
  }

  return scored.slice(0, topK);
};
