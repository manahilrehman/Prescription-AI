import { describe, expect, it } from "vitest";
import {
  GeminiPrescriptionExtractionSchema,
  PrescriptionPatchSchema,
} from "@/lib/schemas/prescription";

describe("Zod validation schemas", () => {
  it("accepts structured Gemini extraction output with nullable unreadable fields", () => {
    const sample = {
      doctor_name: {
        extracted_value: null,
        status: "unreadable",
        needs_verification: true,
        evidence_or_note: "Signature illegible",
      },
      clinic_name: {
        extracted_value: "City Health",
        status: "readable",
        needs_verification: false,
        evidence_or_note: null,
      },
      prescription_date: {
        extracted_value: null,
        status: "missing",
        needs_verification: true,
        evidence_or_note: "Date not printed",
      },
      medicines: [
        {
          medicine_name: {
            extracted_value: "Amoxicillin",
            status: "readable",
            needs_verification: false,
            evidence_or_note: null,
          },
          brand_name: {
            extracted_value: null,
            status: "missing",
            needs_verification: true,
            evidence_or_note: null,
          },
          generic_ingredient: {
            extracted_value: "Amoxicillin",
            status: "readable",
            needs_verification: false,
            evidence_or_note: null,
          },
          strength: {
            extracted_value: "500 mg",
            status: "readable",
            needs_verification: false,
            evidence_or_note: null,
          },
          dosage_form: {
            extracted_value: "Capsule",
            status: "readable",
            needs_verification: false,
            evidence_or_note: null,
          },
          dosage_instructions: {
            extracted_value: "1 capsule every 8 hours",
            status: "readable",
            needs_verification: false,
            evidence_or_note: null,
          },
          frequency: {
            extracted_value: "TDS",
            status: "readable",
            needs_verification: false,
            evidence_or_note: null,
          },
          timing: {
            extracted_value: "After meals",
            status: "unclear",
            needs_verification: true,
            evidence_or_note: "Handwriting faint",
          },
        },
      ],
      overall_notes: "Verify timing against physical Rx.",
    };

    const parsed = GeminiPrescriptionExtractionSchema.safeParse(sample);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid date formats in PrescriptionPatchSchema", () => {
    const bad = PrescriptionPatchSchema.safeParse({
      prescription_date: "30/11/2026",
    });
    expect(bad.success).toBe(false);
  });
});
