-- =============================================================================
-- Prescription AI - Initial PostgreSQL Schema
-- Run this migration in Supabase SQL Editor or via Supabase CLI.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- A. profiles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  phone_number TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- D. medicine_catalog (created before prescription_medicines due to FK)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medicine_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT NOT NULL,
  generic_name TEXT NOT NULL,
  active_ingredients TEXT NOT NULL,
  strength TEXT NOT NULL,
  dosage_form TEXT NOT NULL,
  release_formulation TEXT,
  route_of_administration TEXT,
  manufacturer TEXT NOT NULL,
  registration_number TEXT NOT NULL UNIQUE,
  pack_size TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_reference TEXT NOT NULL,
  source_url TEXT,
  source_updated_at TIMESTAMPTZ,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (
    verification_status IN ('verified', 'provisional', 'unverified')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medicine_catalog_brand ON public.medicine_catalog (LOWER(brand_name));
CREATE INDEX IF NOT EXISTS idx_medicine_catalog_generic ON public.medicine_catalog (LOWER(generic_name));
CREATE INDEX IF NOT EXISTS idx_medicine_catalog_ingredients ON public.medicine_catalog (LOWER(active_ingredients));
CREATE INDEX IF NOT EXISTS idx_medicine_catalog_match_tuple ON public.medicine_catalog (
  LOWER(active_ingredients),
  LOWER(strength),
  LOWER(dosage_form)
);

CREATE TRIGGER trg_medicine_catalog_updated_at
  BEFORE UPDATE ON public.medicine_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- B. prescriptions
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  original_image_path TEXT NOT NULL,
  prescription_date DATE,
  doctor_name TEXT,
  clinic_name TEXT,
  extraction_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    extraction_status IN ('pending', 'processing', 'completed', 'failed')
  ),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('unverified', 'needs_review', 'verified')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_user_created ON public.prescriptions (user_id, created_at DESC);

CREATE TRIGGER trg_prescriptions_updated_at
  BEFORE UPDATE ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- C. prescription_medicines
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prescription_medicines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  medicine_id UUID REFERENCES public.medicine_catalog(id) ON DELETE SET NULL,
  extracted_name TEXT,
  confirmed_medicine_name TEXT,
  generic_name TEXT,
  strength TEXT,
  dosage_form TEXT,
  dosage TEXT,
  frequency TEXT,
  timing TEXT,
  instructions TEXT,
  extraction_status TEXT NOT NULL DEFAULT 'unclear' CHECK (
    extraction_status IN ('readable', 'unclear', 'unreadable', 'missing', 'user_edited')
  ),
  evidence_or_note TEXT,
  user_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prescription_medicines_rx ON public.prescription_medicines (prescription_id);

CREATE TRIGGER trg_prescription_medicines_updated_at
  BEFORE UPDATE ON public.prescription_medicines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- E. medicine_prices
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medicine_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID NOT NULL REFERENCES public.medicine_catalog(id) ON DELETE CASCADE,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  currency TEXT NOT NULL DEFAULT 'PKR',
  pack_size TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT,
  effective_date DATE NOT NULL,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (medicine_id, pack_size, source_name, effective_date)
);

CREATE INDEX IF NOT EXISTS idx_medicine_prices_medicine ON public.medicine_prices (medicine_id, effective_date DESC);

-- -----------------------------------------------------------------------------
-- F. medicine_alternatives
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medicine_alternatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_medicine_id UUID NOT NULL REFERENCES public.medicine_catalog(id) ON DELETE CASCADE,
  alternative_medicine_id UUID NOT NULL REFERENCES public.medicine_catalog(id) ON DELETE CASCADE,
  match_type TEXT NOT NULL CHECK (
    match_type IN ('exact_composition_match', 'partial_match', 'not_equivalent', 'insufficient_data')
  ),
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('verified', 'pending', 'rejected')
  ),
  source_reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (original_medicine_id <> alternative_medicine_id),
  UNIQUE (original_medicine_id, alternative_medicine_id)
);

CREATE INDEX IF NOT EXISTS idx_medicine_alternatives_orig ON public.medicine_alternatives (original_medicine_id);

-- -----------------------------------------------------------------------------
-- G. prescription_processing
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prescription_processing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id UUID NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'google_gemini',
  model_name TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'processing' CHECK (
    processing_status IN ('queued', 'processing', 'completed', 'failed')
  ),
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_prescription_processing_rx ON public.prescription_processing (prescription_id, started_at DESC);

-- -----------------------------------------------------------------------------
-- H. activity_logs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON public.activity_logs (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- I. user_settings
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_preferences JSONB NOT NULL DEFAULT '{"safety_alerts": true, "email_summaries": false}'::jsonb,
  privacy_preferences JSONB NOT NULL DEFAULT '{"mask_patient_names": false, "reduced_motion_3d": false}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- J. medicine_data_sources & import audit log
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medicine_data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name TEXT NOT NULL UNIQUE,
  source_url TEXT,
  source_type TEXT NOT NULL CHECK (
    source_type IN ('official_registry', 'authorized_csv', 'licensed_provider', 'public_dataset')
  ),
  permission_status TEXT NOT NULL DEFAULT 'review_required' CHECK (
    permission_status IN ('permitted', 'restricted', 'review_required')
  ),
  last_sync_at TIMESTAMPTZ,
  sync_status TEXT NOT NULL DEFAULT 'idle' CHECK (
    sync_status IN ('idle', 'completed', 'partial', 'failed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.medicine_import_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  source_name TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  inserted_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  rejected_count INTEGER NOT NULL DEFAULT 0,
  rejected_rows JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Automatic profile + settings creation on auth.users signup
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
