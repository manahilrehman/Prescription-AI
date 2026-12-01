# Prescription AI — Full-Stack Setup Guide

This guide walks through configuring **Supabase PostgreSQL**, **Supabase Auth**, **Supabase Private Storage**, **Google Gemini API (`gemini-3.8-flash`)**, and the **Verified Medicine CSV Importer** so Prescription AI runs end-to-end with real data.

---

## 1. Prerequisites

- Node.js 22+ (Node 24 recommended) and npm
- A [Supabase](https://supabase.com/) project (Free tier works for development)
- A [Google AI Studio](https://aistudio.google.com/apikey) API key for Gemini

---

## 2. Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` (or edit the existing `.env.local` in the project root). **Never commit `.env.local` to Git.**

| Variable | Visibility | Where to Obtain It |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (browser + server) | Supabase Dashboard → **Project Settings** → **API** → **Project URL** |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public (browser + server) | Supabase Dashboard → **Project Settings** → **API** → **Publishable / anon key** |
| `SUPABASE_SECRET_KEY` | **Server-only** | Supabase Dashboard → **Project Settings** → **API** → **Service role / Secret key** |
| `GEMINI_API_KEY` | **Server-only** | [Google AI Studio](https://aistudio.google.com/apikey) → **Create API Key** |
| `GEMINI_MODEL` | **Server-only** | Defaults to `gemini-3.8-flash` |
| `NEXT_PUBLIC_APP_URL` | Public | `http://localhost:3000` locally, or your deployed HTTPS origin |

### Switching Between Free and Paid Gemini API Setups

- **Development / Free Tier:** Generate a free API key in Google AI Studio and set `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.8-flash` in `.env.local`.
- **Paid / Production Tier:** Enable billing on the Google Cloud project linked to your AI Studio key (or replace `GEMINI_API_KEY` with your billed key) and restart the server. No application code changes are required.

---

## 3. Supabase Database Migrations

Run both SQL migration files in order inside **Supabase Dashboard → SQL Editor** (or via Supabase CLI `supabase db push`):

1. `supabase/migrations/001_initial_schema.sql`
   - Creates all relational tables: `profiles`, `prescriptions`, `prescription_medicines`, `medicine_catalog`, `medicine_prices`, `medicine_alternatives`, `prescription_processing`, `activity_logs`, `user_settings`, `medicine_data_sources`, and `medicine_import_runs`.
   - Creates the automatic `handle_new_user()` trigger so every newly registered user receives a `profiles` and `user_settings` row automatically.
2. `supabase/migrations/002_storage_and_rls.sql`
   - Enables Row Level Security (RLS) across every table.
   - Enforces user ownership policies (`auth.uid() = user_id`), role-escalation protection on `profiles`, admin-only write access to `medicine_catalog` / `medicine_prices`, and private storage buckets (`prescription-images` and `avatars`) scoped to `${auth.uid()}/...`.

---

## 4. Supabase Auth & Redirect URLs

In **Supabase Dashboard → Authentication → URL Configuration**:

1. Set **Site URL** to `http://localhost:3000` (or your production domain).
2. Add Redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/reset-password`
3. Under **Authentication → Providers → Email**, keep email confirmation enabled for production (you may temporarily toggle it off during local testing if desired).

---

## 5. Private Storage Buckets Verification

Migration `002_storage_and_rls.sql` automatically creates two **private** (`public = false`) buckets:

- `prescription-images` (10 MB limit, `image/jpeg`, `image/png`)
- `avatars` (5 MB limit, `image/jpeg`, `image/png`, `image/webp`)

Both buckets enforce folder-prefix ownership (`(storage.foldername(name))[1] = auth.uid()::text`) and images are served strictly via short-lived signed URLs generated server-side after verifying record ownership.

---

## 6. Importing Verified Medicine Catalog Data (Admin)

Prescription AI **never** seeds fabricated medicine records or fake prices.

### Legal & Reuse Note (DRAP / Public Registries)
- Check the official source's disclaimer and permitted reuse conditions before importing any dataset.
- DRAP provisional/public listings are reference portals and do not grant blanket scraping rights. Do **not** scrape portals whose terms prohibit bulk extraction.
- Use the built-in **Admin CSV Import** workflow with authorized, permitted datasets.

### Promoting an Admin User & Importing CSV

1. Register a normal user account in the web app.
2. Promote that user in **Supabase SQL Editor**:
   ```sql
   UPDATE public.profiles
   SET role = 'admin'
   WHERE email = 'your-admin-email@example.com';
   ```
3. Sign out and sign back in, then navigate to `/admin/medicines`.
4. Upload or paste a CSV containing the required columns:
   `brand_name,generic_name,active_ingredients,strength,dosage_form,manufacturer,registration_number,pack_size,source_reference`
   *(Optional columns: `release_formulation,route_of_administration,source_url,verification_status,price,currency,effective_date,price_source_name,price_source_url`)*
5. Invalid rows, duplicate registration numbers, and missing required fields are automatically rejected and reported with exact line numbers.

---

## 7. Running Locally & Testing

```powershell
# Install dependencies
npm.cmd install

# Run automated unit tests (matching, price rules, CSV importer, Zod schemas, Gemini env guard)
npm.cmd test

# Type-check & lint
npx.cmd tsc --noEmit
npm.cmd run lint

# Run development server
npm.cmd run dev
```

Open `http://localhost:3000`.

---

## 8. Deploying to Production (Vercel / Node)

1. Configure all environment variables from `.env.example` in your hosting provider's secret manager (keep `SUPABASE_SECRET_KEY` and `GEMINI_API_KEY` server-only).
2. Update `NEXT_PUBLIC_APP_URL` and Supabase Auth Redirect URLs to your production HTTPS domain.
3. Run `npm.cmd run build` and `npm.cmd run start`.
