export type ExtractionStatus = "pending" | "processing" | "completed" | "failed";
export type VerificationStatus = "unverified" | "needs_review" | "verified";
export type FieldExtractionStatus =
  | "readable"
  | "unclear"
  | "unreadable"
  | "missing"
  | "user_edited";

export type MatchType =
  | "exact_composition_match"
  | "partial_match"
  | "not_equivalent"
  | "insufficient_data";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  avatar_url: string | null;
  avatar_signed_url?: string | null;
  role: "user" | "admin";
  created_at: string;
  updated_at: string;
}

export interface CheaperGenericOption {
  medicine_id: string;
  brand_name: string;
  generic_name: string;
  strength: string;
  dosage_form: string;
  pack_size: string;
  manufacturer: string;
  price: number;
  currency: string;
  source_name: string;
  effective_date: string;
  reference_brand_price: number;
  reference_currency: string;
}

export interface PrescriptionMedicine {
  id: string;
  prescription_id: string;
  medicine_id: string | null;
  extracted_name: string | null;
  confirmed_medicine_name: string | null;
  generic_name: string | null;
  strength: string | null;
  dosage_form: string | null;
  dosage: string | null;
  frequency: string | null;
  timing: string | null;
  instructions: string | null;
  extraction_status: FieldExtractionStatus;
  evidence_or_note: string | null;
  user_verified: boolean;
  cheaper_generic_option?: CheaperGenericOption | null;
  created_at: string;
  updated_at: string;
}

export interface PrescriptionProcessing {
  id: string;
  prescription_id: string;
  provider: string;
  model_name: string;
  processing_status: "queued" | "processing" | "completed" | "failed";
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export interface Prescription {
  id: string;
  user_id: string;
  title: string;
  original_image_path: string;
  signed_image_url?: string | null;
  prescription_date: string | null;
  doctor_name: string | null;
  clinic_name: string | null;
  extraction_status: ExtractionStatus;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
  prescription_medicines?: PrescriptionMedicine[];
  prescription_processing?: PrescriptionProcessing[];
}

export interface MedicinePrice {
  id: string;
  medicine_id: string;
  price: number;
  currency: string;
  pack_size: string;
  source_name: string;
  source_url: string | null;
  effective_date: string;
  last_verified_at: string;
  created_at: string;
}

export interface MedicineCatalogItem {
  id: string;
  brand_name: string;
  generic_name: string;
  active_ingredients: string;
  strength: string;
  dosage_form: string;
  release_formulation: string | null;
  route_of_administration: string | null;
  manufacturer: string;
  registration_number: string;
  pack_size: string;
  source_name: string;
  source_reference: string;
  source_url: string | null;
  source_updated_at: string | null;
  verification_status: "verified" | "provisional" | "unverified";
  created_at: string;
  updated_at: string;
  medicine_prices?: MedicinePrice[];
}

export interface MedicineAlternativeMatch {
  candidate: MedicineCatalogItem;
  match_type: MatchType;
  reasons: string[];
  price_comparable: boolean;
  price_comparison_note: string;
  latest_verified_price: MedicinePrice | null;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  prescription_id: string | null;
  activity_type: string;
  description: string;
  created_at: string;
}

export interface UserSettings {
  id?: string;
  user_id?: string;
  notification_preferences: {
    safety_alerts: boolean;
    email_summaries: boolean;
  };
  privacy_preferences: {
    mask_patient_names: boolean;
    reduced_motion_3d: boolean;
  };
}

export interface MedicineDataSource {
  id: string;
  source_name: string;
  source_url: string | null;
  source_type: string;
  permission_status: "permitted" | "restricted" | "review_required";
  last_sync_at: string | null;
  sync_status: string;
  created_at: string;
}

export interface MedicineImportRun {
  id: string;
  admin_user_id: string;
  source_name: string;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  rejected_count: number;
  rejected_rows: Array<{ rowNumber: number; reason: string; raw?: Record<string, string> }>;
  created_at: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "warning" | "error" | "info";
}
