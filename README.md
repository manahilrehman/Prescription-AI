# Prescription AI — Doctor's Prescription Digitizer & Assistant

A full-stack healthcare web application that converts handwritten prescription images into structured, user-verifiable digital medicine tables using **Next.js (App Router + TypeScript)**, **Supabase (PostgreSQL, Auth, Private Storage, Realtime)**, **Google Gemini (`gemini-3.8-flash`)**, **Tailwind CSS**, **Three.js / React Three Fiber**, and **Zod**.

## Key Capabilities

- **Secure Authentication & Profile Management:** Registration, login, email verification, forgot/reset password, private avatar storage, preferences, and account deletion via Supabase Auth.
- **Private Prescription Upload & AI Digitization:** Validated JPG/JPEG/PNG uploads stored in private user-scoped Supabase Storage buckets, processed server-side with Google Gemini (`gemini-3.8-flash`), strictly validated with Zod, and returned with `null` + verification flags for unclear handwriting.
- **Human-in-the-Loop Verification:** Side-by-side original image viewer, inline row editing, per-medicine verification checkboxes, printable/downloadable summaries, and prominent medical safety notices.
- **Verified Medicine Catalog & Composition Matching:** Administrator CSV importer with source tracking, duplicate rejection, and strict matching across active ingredients, combination compositions, strength, dosage form, release formulation, and pack-size-validated verified prices.
- **3D Healthcare Experience:** Interactive Three.js / React Three Fiber visuals on the homepage, dashboard, scanner, and 3D presentation page with automatic WebGL detection and 2D fallback.

## Project Structure

- `src/app/` — Pages (`/` Home, `/about`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/presentation`, `/dashboard/*`, `/admin/medicines`) & Route Handlers (`/api/*`, `/auth/callback`)
- `src/lib/` — Environment validation, Supabase SSR & admin clients, Google Gemini extraction service, medicine matching & price engine, CSV importer, and Zod schemas
- `src/components/` — 3D Three.js components (`3d/`), Dashboard layout & Results editor (`dashboard/`), shared UI (`ui/`)
- `supabase/migrations/` — PostgreSQL schema (`001_initial_schema.sql`) and RLS + private storage policies (`002_storage_and_rls.sql`)
- `tests/` — Vitest automated test suite

## Getting Started

See [SETUP.md](./SETUP.md) for complete environment, Supabase SQL migration, private storage, Gemini API key, and CSV catalog import instructions.

```powershell
npm.cmd install
npm.cmd test
npm.cmd run dev
```
