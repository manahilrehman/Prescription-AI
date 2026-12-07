# Prescription AI — Presentation & Code Map Guide

Ye guide aap ko **5-second** mein bataye gi ke website ka har page, har section, image upload, AI scanning, aur generic medicine lookup **kis exact file mein** likha hai — taake presentation mein aap asaani se Sir ko har code section dikha saken.

---

## 1. Har File `page.tsx`, `layout.tsx`, ya `route.ts` Kyun Kehlaati Hai? (Sir Ko Batane Ke Liye)
Next.js (App Router) mein **folder ka naam URL banata hai**, aur Next.js khud in fixed file names ko pehchanta hai:
- `src/app/page.tsx` → Main Homepage (`/`)
- `src/app/login/page.tsx` → Login Page (`/login`)
- `src/app/register/page.tsx` → Signup / Register Page (`/register`)
- `src/app/dashboard/page.tsx` → Main Dashboard (`/dashboard`)
- `src/app/layout.tsx` → Global Website Frame (fonts, dark background `#080E1B`, auth provider)
- `src/app/globals.css` → Poori website ke colors, glass cards, aur dark-theme CSS
- `src/app/api/.../route.ts` → Backend server APIs (image upload, Gemini AI scan, database queries)

> In file names ko change nahi kiya ja sakta warna Next.js routes 404 de dete hain — is liye har page ke andar sab se upar clear comments laga diye gaye hain taake kholte hi pata chal jaye ye kis page ka code hai.

---

## 2. Public Pages (Website Ka Bahar Wala Hissa)

| Page / Section | File Path | Is File Mein Kya Hai |
|---|---|---|
| **Main Homepage** (`/`) | `src/app/page.tsx` | **Hero Section**, **Upload & Scan Section**, **Services / Features Section**, **How It Works**, **Benefits**, **Medical Safety Notice** |
| **About Page** (`/about`) | `src/app/about/page.tsx` | Mission, Problem, Solution, Key Features, Medical Safety |
| **Login Page** (`/login`) | `src/app/login/page.tsx` | Email/password login + email verification resend |
| **Register Page** (`/register`) | `src/app/register/page.tsx` | New account creation |
| **Forgot / Reset Password** | `src/app/forgot-password/page.tsx` & `src/app/reset-password/page.tsx` | Password recovery pages |
| **Top Navbar & Footer** | `src/components/ui/Navbar.tsx` & `src/components/ui/Footer.tsx` | Top navigation bar aur footer links |

---

## 3. User Dashboard Pages (`/dashboard/...`)

| Dashboard Page | File Path | Is File Mein Kya Hai |
|---|---|---|
| **Dashboard Sidebar & Header** | `src/components/dashboard/DashboardShell.tsx` | Left sidebar menu (`Overview`, `Upload Prescription`, `My Prescriptions`, `Latest Results`, `Medicine Information`, `Profile`, `Settings`) |
| **Main Dashboard Overview** | `src/app/dashboard/page.tsx` | Live total counts, Recent Prescriptions, Recent Activity, Quick Access |
| **Image Upload & Scan UI** | `src/app/dashboard/upload/page.tsx` → `src/components/prescription/PrescriptionUploadScanner.tsx` | Drag & drop image box, upload progress, 4-stage AI scan status, aur inline results |
| **Scan Results & Verification** | `src/app/dashboard/results/[id]/page.tsx` → `src/components/dashboard/ResultsView.tsx` | Extracted medicines table, Original Image preview, Edit/Verify rows, Cheaper Generic notice, Print/Download |
| **Prescription History** | `src/app/dashboard/history/page.tsx` | Purani prescriptions search, filter, sort, aur delete |
| **Generic Medicine & Price Search** | `src/app/dashboard/medicines/page.tsx` | Aap ki scanned medicines + live CMS NADAC & openFDA generic price comparison |
| **Profile & Settings** | `src/app/dashboard/profile/page.tsx` | Profile edit, avatar photo upload, change password, privacy settings |

---

## 4. Image Upload, AI Scan & Generic Price Backend (`src/app/api/` & `src/lib/`)

| Kaam | File Path | Kya Karta Hai |
|---|---|---|
| **Prescription Image Upload API** | `src/app/api/prescriptions/upload/route.ts` | Image (JPG/PNG) check kar ke Supabase private bucket `prescription-images` mein save karta hai |
| **AI Prescription Scan API** | `src/app/api/prescriptions/[id]/process/route.ts` | Private image download kar ke Google Gemini ko bhejta hai aur result PostgreSQL mein save karta hai |
| **Google Gemini AI Prompt & Model** | `src/lib/ai/gemini.ts` | Gemini Vision prompt, unreadable text rules, aur fallback models |
| **Live Generic & Price Lookup** | `src/lib/medicines/externalApis.ts` & `src/lib/medicines/cheaperOption.ts` | Official **openFDA** aur **CMS NADAC 2026** se sasti generic aur real price match nikalta hai |
| **Medicine Search & Equivalents API** | `src/app/api/medicines/search/route.ts` & `src/app/api/medicines/[id]/alternatives/route.ts` | `/dashboard/medicines` search aur comparison modal ko real data deta hai |
| **User Session / Auth Context** | `src/context/AppContext.tsx` & `src/proxy.ts` | Logged-in user session aur protected routes (`/dashboard/*`) control karta hai |
| **Supabase Database & Storage SQL** | `supabase/FULL_SETUP_RUN_THIS.sql` | Saari tables, RLS security policies, aur private buckets setup |

---

## 5. Offline UI Preview & Automated Tests

- **Offline Preview (No Internet):** `offline-preview/index.html` (Double-click in File Explorer to preview dark theme UI without server/internet)
- **Automated Tests:** `tests/*.test.ts` (Run `npm.cmd test` — checks CSV importer, medicine matching, Zod schemas, and Gemini config)
