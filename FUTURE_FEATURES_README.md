# FixItNow — Feature Review & Future Roadmap (AI & Core Enhancements)

This document reviews the **current implemented features and gaps** in the **FixItNow** codebase (`front-end/` + `server/`) and outlines a prioritized roadmap of **AI-powered features** and **core platform features** you can implement next.

> Existing setup & current feature documentation: [`README.md`](./README.md) · [`features.md`](./features.md)

---

## 📑 Table of Contents

1. [Codebase Feature Review (What Exists Today)](#1-codebase-feature-review-what-exists-today)
2. [Current Gaps & Partially Built Areas](#2-current-gaps--partially-built-areas)
3. [AI-Powered Features to Implement (High Impact)](#-3-ai-powered-features-to-implement-high-impact)
   - [A. Customer-Facing AI Features](#a-customer-facing-ai-features)
   - [B. Technician-Facing AI Features](#b-technician-facing-ai-features)
   - [C. Smart Matching, Trust & Pricing AI](#c-smart-matching-trust--pricing-ai)
   - [D. Admin & Operations AI](#d-admin--operations-ai)
4. [Core & Non-AI Features to Implement](#4-core--non-ai-features-to-implement)
5. [Recommended AI Tech Stack & Architecture Fit](#5-recommended-ai-tech-stack--architecture-fit)
6. [Suggested Phased Implementation Plan](#6-suggested-phased-implementation-plan)

---

## 1. Codebase Feature Review (What Exists Today)

Based on the current `server/` (Express + TypeScript + Prisma/PostgreSQL + Redis/BullMQ) and `front-end/` (Next.js App Router + Tailwind + MapLibre GL/Deck.gl + Recharts):

| Area | Implemented Capabilities | Key Modules / Routes |
|---|---|---|
| **Auth & Roles** | Registration (`CUSTOMER` / `TECHNICIAN`), bcrypt hashing, JWT access/refresh in httpOnly cookies, forgot/reset password (link + 6-digit PIN), profile update with GPS `latitude`/`longitude`, admin ban/unban. | `server/src/modules/auth/`, `front-end/app/(auth)/` |
| **Catalog & Discovery** | Public categories, paginated/filtered/sorted services, single service details, technician directory, public technician profiles with ratings & availability. | `server/src/modules/servicesTechnicians/`, `front-end/app/(public)/` |
| **Bookings & Scheduling** | Weekly technician availability slots, slot-conflict checks, booking lifecycle (`REQUESTED → ACCEPTED → PAID → IN_PROGRESS → COMPLETED`, `DECLINED`, `CANCELLED`), customer cancellation, PDF receipt download. | `server/src/modules/bookings/`, `server/src/modules/technician/`, `front-end/app/booking/` |
| **Payments & Auto-Cancel** | **SSLCOMMERZ** session creation & transaction validation, customer payment history, PDF invoices, plus cron job auto-cancelling unpaid bookings after **60 minutes** with a **10-minute** warning email. | `server/src/modules/payments/`, `server/src/modules/SSL/`, `server/src/jobs/bookingReminders.job.ts` |
| **Interactive Map & Location** | MapLibre GL + Deck.gl map, Nominatim geocoding (bounded to Bangladesh), **Haversine** nearest-first search for nearby technicians (`/map/technicians`) and open tasks (`/map/tasks`), plus `LocationHistory` endpoints (`/map/locations`). | `server/src/modules/map/`, `front-end/components/map/MapView.tsx` |
| **Task / Job-Request Marketplace** | Customers post open tasks (`OPEN → BOOKED → CLOSED`) with GPS & budget; technicians apply once with a cover message; customers review & accept an application. | `server/src/modules/jobRequests/`, `front-end/app/dashboard/customer/tasks/`, `front-end/app/tasks/[id]/` |
| **Reviews & Ratings** | One 1–5 star rating + comment per completed booking, rolled into technician average ratings. | `server/src/modules/reviews/` |
| **Notifications & Queues** | **BullMQ + Redis** email queue (with direct SMTP fail-safe fallback), 16+ EJS templates, PDFKit attachments, and 15-minute `node-cron` reminders (24h, 2h, stale requests, review reminders). | `server/src/queues/emailQueue.ts`, `server/src/services/notification.service.ts` |
| **Media & Admin** | Cloudinary single-image upload, Recharts admin analytics overview, user banning, searchable bookings table, category management. | `server/src/modules/uploads/`, `server/src/modules/admin/`, `front-end/app/dashboard/admin/` |

---

## 2. Current Gaps & Partially Built Areas

Reviewing the codebase surfaced several concrete gaps worth fixing before or alongside new features:

1. **Mocked Technician Dashboard Pages**:
   - `front-end/app/dashboard/technician/calendar/page.tsx` currently displays static mock schedule data (`August 2026`, `EV-101`).
   - `front-end/app/dashboard/technician/earnings/page.tsx` currently displays static mock USD payout data (`PAY-8801`, `$870.00`, `1099` tax forms) instead of real BDT earnings from `bookings` / `payments`.
2. **Unused Schema / Enum Stubs**:
   - `PaymentProvider` in `server/prisma/schema/enums.prisma` defines `STRIPE` and `SSLCOMMERZ`, but only `SSLCOMMERZ` is implemented.
   - `LocationHistory` (`location_history` table + `/map/locations` routes) exists in the backend, but real-time live technician tracking on the customer's booking/map view is not yet wired up.
3. **No Real-Time Communication**:
   - Customers and technicians have no in-app chat, call masking, or WebSocket/SSE status updates; all coordination relies on email and static phone numbers.
4. **No AI / ML Layer**:
   - Zero AI, LLM, vision, or vector-search dependencies currently exist in either `server/package.json` or `front-end/package.json`. Search in `/map/technicians` and `/services` relies purely on exact/case-insensitive SQL `contains` and `array_contains`.
5. **Missing Verification & Dispute Workflows**:
   - No technician KYC/NID verification status, no before/after job photo proof, and no structured refund/dispute flow.

---

## 🤖 3. AI-Powered Features to Implement (High Impact)

These AI features are tailored directly to **FixItNow's** existing models (`User`, `TechnicianProfile`, `Service`, `Booking`, `JobRequest`, `Review`, `LocationHistory`) and Bangladesh-focused marketplace workflow.

### A. Customer-Facing AI Features

#### 1. Multimodal AI Problem Diagnosis ("Snap & Diagnose")
- **What it does:** A customer uploads 1–3 photos (or a short description) of a home issue—e.g., a leaking sink valve, AC error code, sparking outlet, or cracked wall—and the AI returns:
  - Likely root cause & plain-language explanation
  - **Urgency / safety alert** (e.g., *"Shut off main breaker/water valve immediately"*)
  - Recommended `Category` & matching `Service` listings
  - Estimated repair complexity & **price range in BDT**
  - One-click **"Post as Job Request"** pre-filling title, description, category, and suggested budget on `/dashboard/customer/tasks`.
- **How it fits:** Reuse the existing Cloudinary upload (`POST /uploads/image`) + send the image URL to a Vision LLM (Gemini / GPT-4o / Claude) via a new `POST /api/ai/diagnose` endpoint.

#### 2. Conversational AI Booking & Support Copilot
- **What it does:** A floating chat widget across `/`, `/services`, and `/map` where users can ask:
  - *"I need an electrician in Mirpur tomorrow after 4 PM under 1500 BDT"*
  - *"How does auto-cancellation or refund work?"*
- **How it fits:** Use **LLM tool/function calling** backed by existing services (`servicesTechnicians.service.ts`, `map.service.ts`, `bookings.services.ts`) to search live services, nearby technicians, and free time slots, plus **RAG (Retrieval-Augmented Generation)** over your FAQ, Terms, and Support docs.

#### 3. Semantic & Natural-Language Search (`pgvector`)
- **What it does:** Replaces brittle keyword matching (`q`) so searching *"ac not cooling properly"* or *"kitchen pipe jammed"* accurately finds relevant `Service` titles/descriptions and `TechnicianProfile` bios/skills—even when exact keywords don't match.
- **How it fits:** Enable the **`pgvector`** extension on your existing PostgreSQL database, generate vector embeddings when a `Service` or `TechnicianProfile` is created/updated, and combine vector similarity with Haversine distance in `map.service.ts`.

#### 4. AI Job-Request Scope Writer & Budget Estimator
- **What it does:** On `/dashboard/customer/tasks`, customers type a quick rough note (e.g., *"fridge making noise not cold"*). AI expands it into a structured `JobRequest` (clear symptoms, checklist for technicians, estimated duration) and suggests a realistic `budget` based on historical completed `Booking` prices in that `Category` and area.

#### 5. Bilingual Bangla / Banglish / English Assistant
- **What it does:** Understands **Bangla** and **Banglish** (e.g., *"AC thanda hocche na, Dhanmondi te technician lagbe"*) in search bars, job-request forms, and chat, automatically translating/normalizing queries for matching and translating technician notes/reviews on demand.

---

### B. Technician-Facing AI Features

#### 6. AI Cover-Note & Bid Assistant (Task Marketplace)
- **What it does:** When a technician opens an `OPEN` `JobRequest` on `/tasks/[id]` or `/map`, AI drafts a personalized application `message` highlighting relevant `skills`, `experience`, and completed jobs, and suggests a competitive quote.

#### 7. AI Profile & Service Listing Optimizer
- **What it does:** In `/dashboard/technician/profile` and `/dashboard/technician/services`, analyzes a technician's `bio`, `skills`, and `Service` descriptions to suggest clearer titles, missing skill tags, and pricing recommendations compared to top-rated peers in the same category.

#### 8. AI Pre-Job Diagnostic Brief & Parts Checklist
- **What it does:** Once a booking moves to `ACCEPTED` or `PAID`, summarizes the customer's `notes`, problem photos, and appliance details into a concise checklist of **recommended tools and spare parts** so the technician reduces repeat trips.

#### 9. AI Daily Route & Schedule Optimizer
- **What it does:** Combines a technician's confirmed `Booking` addresses (`latitude`/`longitude`) and `Availability` slots to suggest the most efficient daily visit sequence, travel-time buffers, and gap-filling nearby `JobRequest`s.

---

### C. Smart Matching, Trust & Pricing AI

#### 10. Composite AI Match Score (Beyond Pure Distance)
- **What it does:** Upgrades `/map/technicians` from distance-only sorting to a configurable **Smart Match Score** blending:
  - Haversine distance
  - Semantic skill match (`pgvector`)
  - Rating & AI review sentiment score
  - Historical acceptance / completion rate (`completedJobs` vs `DECLINED`/`CANCELLED`)
  - Typical response speed

#### 11. AI Review Summarizer, Sentiment & Toxicity Filter
- **What it does:**
  - On `/technicians/[id]`, displays an auto-generated **"What customers say"** card (e.g., *"Praised for punctuality & clean work; 2 mentions of higher parts cost"*) refreshed via BullMQ whenever a new `Review` is posted.
  - Screens incoming `Review` comments and `JobRequest` text for profanity, spam, or abusive content before publishing.

#### 12. AI Fraud, Spam & Off-Platform Leakage Detection
- **What it does:** Flags suspicious patterns for Admin review:
  - Repeated fake bookings/reviews between linked accounts
  - Phone numbers, external links, or off-platform payment solicitation inside `notes` / `message` / chat
  - Sudden spikes in cancellations or unusually low/high pricing anomalies

#### 13. AI Technician KYC / Certificate Verification (OCR + Vision)
- **What it does:** During technician onboarding, technicians upload their NID / trade license / training certificate; a Vision/OCR pipeline extracts name, ID number, and expiry date, checks image clarity/tampering, and pre-fills the Admin verification queue.

#### 14. Dynamic Pricing & Demand Forecasting
- **What it does:** Analyzes seasonal/hourly booking volume by `Category` and city zone (e.g., AC servicing surges in April–June) to recommend peak/off-peak pricing windows or notify idle technicians where demand is spiking.

---

### D. Admin & Operations AI

#### 15. Natural-Language Admin Analytics Copilot ("Ask FixItNow")
- **What it does:** In `/dashboard/admin`, lets admins ask questions in plain English—e.g., *"Show top 5 categories by revenue this month and technicians with >20% cancellation rate"*—returning validated read-only query results and instant Recharts charts.

#### 16. Booking No-Show & Auto-Cancel Risk Scoring
- **What it does:** Predicts which `REQUESTED` / `ACCEPTED` bookings are likely to miss the 60-minute payment window or be cancelled last minute, triggering smarter, earlier reminders or backup technician suggestions.

---

## 4. Core & Non-AI Features to Implement

Alongside AI, these core marketplace features will make FixItNow production-complete:

### Finish Existing Dashboard Modules
- **Real Technician Calendar (`/dashboard/technician/calendar`):** Connect to `GET /technician/bookings` and `GET /technician/availability` with day/week views and reschedule actions.
- **Real Technician Earnings & Payouts (`/dashboard/technician/earnings`):** Compute gross revenue, platform commission, net withdrawable balance, and payout history from completed `Payment`/`Booking` records (in **BDT** with bKash/Nagad/bank payout requests instead of mock USD/$1099 data).

### Real-Time & Location Experience
- **In-App Real-Time Chat (Socket.IO / Pusher):** Per-booking and per-job-request messaging with image attachments and read receipts.
- **Live Technician Tracking & ETA:** Stream technician coordinates (leveraging the existing `LocationHistory` model) to the customer's MapLibre view when booking status is `IN_PROGRESS`.
- **In-App Notification Center + Push/SMS:** Bell icon dropdown in `navbar.tsx` plus **Web Push** and **SMS** (e.g., SSL Wireless / Twilio) for OTPs and urgent booking alerts.

### Payments, Trust & Booking Lifecycle
- **Stripe Integration (Multi-Gateway):** Complete `STRIPE` alongside `SSLCOMMERZ` (already defined in `PaymentProvider` enum).
- **Job Start/Complete OTP Verification & Photo Proof:** 4-digit OTP shared by customer to start/finish work + mandatory before/after photos uploaded to Cloudinary.
- **Technician KYC Verification Badge:** Add `isVerified` / `verificationStatus` and document uploads on `TechnicianProfile` with an Admin review tab.
- **Seamless `JobRequest` → `Booking` Conversion:** Accepting a technician's application automatically creates a pre-filled `Booking` ready for SSLCOMMERZ payment.
- **Dispute Resolution & Refunds:** Customer dispute submission, admin mediation, and partial/full refund tracking.
- **Promo Codes, Loyalty & Recurring Maintenance:** Discount coupons and scheduled monthly/quarterly bookings (e.g., AC servicing, deep cleaning).
- **Technician Replies to Reviews:** Allow technicians to respond publicly to customer reviews.

### Engineering & Production Hardening
- **Automated Test Suite:** Unit & integration tests (Vitest/Jest + Supertest) for booking slot conflicts, payment webhooks, and RBAC guards + Playwright E2E tests.
- **API Documentation:** Auto-generated OpenAPI / Swagger UI (`/api/docs`) replacing static Postman-only docs.
- **Observability & Caching:** Sentry error tracking, structured logging, and Redis caching for public `/services`, `/categories`, and `/map` queries.

---

## 5. Recommended AI Tech Stack & Architecture Fit

You do **not** need a separate microservice to start—everything fits cleanly into your current TypeScript monorepo:

| Capability | Recommended Tooling | Why It Fits FixItNow |
|---|---|---|
| **LLM & Vision API** | **Google Gemini (`@google/genai`)** or **OpenAI (`openai`)** + **Vercel AI SDK (`ai`)** | Supports multimodal image diagnosis, JSON structured outputs, tool calling, and streaming chat responses in Next.js App Router. |
| **Vector Search / RAG** | **PostgreSQL `pgvector`** (via Prisma raw queries or unsupported column) | Zero new database infrastructure—lives right inside your existing PostgreSQL DB alongside `Service` and `TechnicianProfile`. |
| **Async AI Jobs** | **BullMQ + Redis** (already installed) | Offloads slow tasks (embedding generation, review summarization, fraud scoring, KYC OCR) out of HTTP request/response cycles. |
| **Caching & Rate Limiting** | **Redis (`ioredis`)** + `express-rate-limit` (already installed) | Caches repeated AI diagnoses/FAQ answers and protects LLM endpoints from abuse and token cost spikes. |
| **Validation & Safety** | **Zod** (already installed) | Enforces strict JSON schemas on AI outputs (suggested category IDs, BDT price ranges, urgency enums). |

### Suggested Prisma Additions (Example)

```prisma
// Add to Service & TechnicianProfile (with pgvector extension enabled)
// embedding Unsupported("vector(768)")?

model AiDiagnosis {
  id                 String   @id @default(uuid())
  userId             String?
  imageUrl           String?
  prompt             String
  detectedCategoryId String?
  urgency            String   // LOW | MEDIUM | EMERGENCY
  estimatedMinBdt    Float?
  estimatedMaxBdt    Float?
  summary            String
  safetyTips         Json?
  createdAt          DateTime @default(now())
}

model ConversationMessage {
  id           String   @id @default(uuid())
  bookingId    String?
  jobRequestId String?
  senderId     String
  content      String
  attachmentUrl String?
  createdAt    DateTime @default(now())
}
```

---

## 6. Suggested Phased Implementation Plan

| Phase | Focus | Deliverables |
|---|---|---|
| **Phase 1: Core Cleanup & Quick AI Wins** | Fix gaps + high-visibility AI | 1. Wire Technician Calendar & Earnings to real DB APIs.<br>2. Add **AI Job-Request Writer & Budget Estimator**.<br>3. Add **AI Review Summarizer** on `/technicians/[id]`.<br>4. Add **AI Smart Cover-Note** for technician task applications. |
| **Phase 2: Flagship AI Differentiators** | Multimodal + Smart Search | 1. **"Snap & Diagnose"** photo diagnostic flow (`Cloudinary` + Vision LLM → `JobRequest`).<br>2. **`pgvector` Semantic Search** + **Composite AI Match Score** on `/map`.<br>3. **Conversational AI Booking Copilot** with Bangla/Banglish support. |
| **Phase 3: Real-Time & Trust Platform** | Live UX + Safety | 1. Real-time **In-App Chat** + **Live Technician Tracking** (`LocationHistory`).<br>2. **Technician KYC OCR** + Admin verification queue.<br>3. **AI Fraud/Leakage Moderation** & **Admin NL Analytics Copilot**. |
| **Phase 4: Scale & Monetization** | Growth & Reliability | 1. **Dynamic Demand Forecasting** & **Route Optimizer**.<br>2. Stripe / multi-gateway payouts, promo codes, recurring bookings.<br>3. E2E Playwright tests, OpenAPI docs, Sentry monitoring. |
