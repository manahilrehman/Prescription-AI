-- =============================================================================
-- Prescription AI - Row Level Security (RLS) & Private Storage Policies
-- =============================================================================

-- Helper function to check admin role safely
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = check_user_id AND role = 'admin'
  );
$$;

-- Enable RLS on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_alternatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_processing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_import_runs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- profiles policies
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own non-privileged profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Prevent authenticated non-admin users from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_user NOT IN ('postgres', 'supabase_admin')
       AND current_setting('role', true) <> 'service_role'
       AND NOT public.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only administrators or server service role may change user roles';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- -----------------------------------------------------------------------------
-- prescriptions policies
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view own prescriptions"
  ON public.prescriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own prescriptions"
  ON public.prescriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prescriptions"
  ON public.prescriptions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own prescriptions"
  ON public.prescriptions FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- prescription_medicines policies (ownership via parent prescription)
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view own prescription medicines"
  ON public.prescription_medicines FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own prescription medicines"
  ON public.prescription_medicines FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own prescription medicines"
  ON public.prescription_medicines FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own prescription medicines"
  ON public.prescription_medicines FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- prescription_processing policies (ownership via parent prescription)
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view own prescription processing"
  ON public.prescription_processing FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own prescription processing"
  ON public.prescription_processing FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own prescription processing"
  ON public.prescription_processing FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.prescriptions p
      WHERE p.id = prescription_id AND p.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- activity_logs & user_settings policies
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view own activity logs"
  ON public.activity_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own activity logs"
  ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own settings"
  ON public.user_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings"
  ON public.user_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own settings"
  ON public.user_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- medicine_catalog, medicine_prices, medicine_alternatives, sources
-- Authenticated users may read verified catalog data; only admins may modify.
-- -----------------------------------------------------------------------------
CREATE POLICY "Authenticated users can read medicine catalog"
  ON public.medicine_catalog FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Only admins can modify medicine catalog"
  ON public.medicine_catalog FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated users can read medicine prices"
  ON public.medicine_prices FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Only admins can modify medicine prices"
  ON public.medicine_prices FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated users can read medicine alternatives"
  ON public.medicine_alternatives FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Only admins can modify medicine alternatives"
  ON public.medicine_alternatives FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Authenticated users can read medicine data sources"
  ON public.medicine_data_sources FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Only admins can modify medicine data sources"
  ON public.medicine_data_sources FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Only admins can view or insert import runs"
  ON public.medicine_import_runs FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- -----------------------------------------------------------------------------
-- Private Storage Bucket: prescription-images
-- Enforces folder path prefix = auth.uid()
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'prescription-images',
  'prescription-images',
  FALSE,
  10485760,
  ARRAY['image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png'];

CREATE POLICY "Users can upload own prescription images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'prescription-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can view own prescription images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'prescription-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own prescription images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'prescription-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Also create private avatar bucket (or reuse user folder inside avatars)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  FALSE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = 5242880;

CREATE POLICY "Users can manage own avatars"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
