import { z } from "zod";

export const ExtractedFieldStatusSchema = z.enum([
  "readable",
  "unclear",
  "unreadable",
  "missing",
]);

export const ExtractedFieldSchema = z.object({
  extracted_value: z.string().nullable(),
  status: ExtractedFieldStatusSchema,
  needs_verification: z.boolean(),
  evidence_or_note: z.string().nullable(),
});

export const ExtractedMedicineItemSchema = z.object({
  medicine_name: ExtractedFieldSchema,
  brand_name: ExtractedFieldSchema,
  generic_ingredient: ExtractedFieldSchema,
  strength: ExtractedFieldSchema,
  dosage_form: ExtractedFieldSchema,
  dosage_instructions: ExtractedFieldSchema,
  frequency: ExtractedFieldSchema,
  timing: ExtractedFieldSchema,
});

export const GeminiPrescriptionExtractionSchema = z.object({
  doctor_name: ExtractedFieldSchema,
  clinic_name: ExtractedFieldSchema,
  prescription_date: ExtractedFieldSchema,
  medicines: z.array(ExtractedMedicineItemSchema),
  overall_notes: z.string().nullable(),
});

export type GeminiPrescriptionExtraction = z.infer<
  typeof GeminiPrescriptionExtractionSchema
>;

export const PrescriptionMedicineUpdateSchema = z.object({
  id: z.string().uuid(),
  confirmed_medicine_name: z.string().trim().min(1).max(200).nullable().optional(),
  generic_name: z.string().trim().max(240).nullable().optional(),
  strength: z.string().trim().max(100).nullable().optional(),
  dosage_form: z.string().trim().max(100).nullable().optional(),
  dosage: z.string().trim().max(200).nullable().optional(),
  frequency: z.string().trim().max(120).nullable().optional(),
  timing: z.string().trim().max(160).nullable().optional(),
  instructions: z.string().trim().max(500).nullable().optional(),
  user_verified: z.boolean().optional(),
});

export const PrescriptionPatchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  doctor_name: z.string().trim().max(160).nullable().optional(),
  clinic_name: z.string().trim().max(160).nullable().optional(),
  prescription_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .nullable()
    .optional(),
  confirm_verification: z.boolean().optional(),
  medicines: z.array(PrescriptionMedicineUpdateSchema).optional(),
});

export const ProfilePatchSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone_number: z.string().trim().max(40).nullable().optional(),
  avatar_url: z.string().trim().max(500).nullable().optional(),
  notification_preferences: z
    .object({
      safety_alerts: z.boolean(),
      email_summaries: z.boolean(),
    })
    .optional(),
  privacy_preferences: z
    .object({
      mask_patient_names: z.boolean(),
      reduced_motion_3d: z.boolean(),
    })
    .optional(),
});

export const CsvImportPayloadSchema = z.object({
  source_name: z.string().trim().min(2).max(160),
  source_url: z.string().trim().url().nullable().optional(),
  source_type: z
    .enum([
      "official_registry",
      "authorized_csv",
      "licensed_provider",
      "public_dataset",
    ])
    .default("authorized_csv"),
  permission_status: z
    .enum(["permitted", "restricted", "review_required"])
    .default("permitted"),
  update_existing: z.boolean().default(true),
  csv_text: z.string().min(10).max(5_000_000),
});
