/**
 * BACKEND API: AI PRESCRIPTION SCAN (POST /api/prescriptions/[id]/process)
 * Downloads private image from Supabase Storage, sends it to Google Gemini Vision,
 * matches medicines, attaches verified cheaper generic prices, and saves results to PostgreSQL.
 */

import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { extractPrescriptionWithGemini } from "@/lib/ai/gemini";
import { getGeminiServerConfig } from "@/lib/env";
import { attachVerifiedCheaperGenerics } from "@/lib/medicines/cheaperOption";
import type { PrescriptionMedicine } from "@/types/prescription";

function isIsoDate(val: string | null): boolean {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing prescription id." }, { status: 400 });
  }

  // Verify ownership explicitly
  const { data: prescription, error: fetchError } = await auth.supabase
    .from("prescriptions")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: `Database error: ${fetchError.message}` },
      { status: 500 }
    );
  }

  if (!prescription) {
    return NextResponse.json(
      { error: "Prescription not found or access denied." },
      { status: 404 }
    );
  }

  const { model } = getGeminiServerConfig();

  // Create processing audit record
  const { data: procRecord } = await auth.supabase
    .from("prescription_processing")
    .insert({
      prescription_id: prescription.id,
      provider: "google_gemini",
      model_name: model,
      processing_status: "processing",
    })
    .select("id")
    .single();

  await auth.supabase
    .from("prescriptions")
    .update({ extraction_status: "processing" })
    .eq("id", prescription.id)
    .eq("user_id", auth.user.id);

  // Download image from private Supabase Storage
  const { data: fileBlob, error: downloadError } = await auth.supabase.storage
    .from("prescription-images")
    .download(prescription.original_image_path);

  if (downloadError || !fileBlob) {
    const errMsg = `Could not download original image from private storage: ${
      downloadError?.message ?? "File unavailable"
    }`;
    if (procRecord?.id) {
      await auth.supabase
        .from("prescription_processing")
        .update({
          processing_status: "failed",
          error_message: errMsg,
          completed_at: new Date().toISOString(),
        })
        .eq("id", procRecord.id);
    }
    await auth.supabase
      .from("prescriptions")
      .update({ extraction_status: "failed" })
      .eq("id", prescription.id)
      .eq("user_id", auth.user.id);

    return NextResponse.json({ error: errMsg }, { status: 500 });
  }

  const mimeType: "image/jpeg" | "image/png" =
    prescription.original_image_path.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/jpeg";
  const imageBase64 = Buffer.from(await fileBlob.arrayBuffer()).toString("base64");

  const aiResult = await extractPrescriptionWithGemini({
    imageBase64,
    mimeType,
  });

  if (!aiResult.ok) {
    if (procRecord?.id) {
      await auth.supabase
        .from("prescription_processing")
        .update({
          model_name: aiResult.model,
          processing_status: "failed",
          error_message: aiResult.message,
          completed_at: new Date().toISOString(),
        })
        .eq("id", procRecord.id);
    }
    await auth.supabase
      .from("prescriptions")
      .update({ extraction_status: "failed" })
      .eq("id", prescription.id)
      .eq("user_id", auth.user.id);

    await auth.supabase.from("activity_logs").insert({
      user_id: auth.user.id,
      prescription_id: prescription.id,
      activity_type: "processing_failed",
      description: `AI extraction failed (${aiResult.code}): ${aiResult.message}`,
    });

    const httpStatus =
      aiResult.code === "RATE_LIMIT"
        ? 429
        : aiResult.code === "MISSING_API_KEY" ||
          aiResult.code === "SERVICE_UNAVAILABLE"
        ? 503
        : aiResult.code === "INVALID_AI_RESPONSE"
        ? 502
        : 500;

    return NextResponse.json(
      {
        error: aiResult.message,
        code: aiResult.code,
        model: aiResult.model,
      },
      { status: httpStatus }
    );
  }

  const extracted = aiResult.data;

  // Replace previous extraction rows if re-processed
  await auth.supabase
    .from("prescription_medicines")
    .delete()
    .eq("prescription_id", prescription.id);

  // Attempt optional catalog linkage only when medicine name is readable
  const medicineRows = await Promise.all(
    extracted.medicines.map(async (item) => {
      const nameVal =
        item.medicine_name.extracted_value || item.brand_name.extracted_value;
      const genericVal = item.generic_ingredient.extracted_value;
      const strengthVal = item.strength.extracted_value;
      const formVal = item.dosage_form.extracted_value;

      let linkedMedicineId: string | null = null;
      if (nameVal && item.medicine_name.status === "readable") {
        const { data: match } = await auth.supabase
          .from("medicine_catalog")
          .select("id")
          .ilike("brand_name", nameVal)
          .eq("verification_status", "verified")
          .limit(1)
          .maybeSingle();
        if (match?.id) linkedMedicineId = match.id;
      }

      const anyUncertain =
        item.medicine_name.needs_verification ||
        item.strength.needs_verification ||
        item.dosage_instructions.needs_verification ||
        item.frequency.needs_verification ||
        item.timing.needs_verification ||
        item.medicine_name.status !== "readable";

      const notes = [
        item.medicine_name.evidence_or_note,
        item.strength.evidence_or_note,
        item.dosage_instructions.evidence_or_note,
        item.timing.evidence_or_note,
      ]
        .filter(Boolean)
        .join(" | ");

      return {
        prescription_id: prescription.id,
        medicine_id: linkedMedicineId,
        extracted_name: nameVal,
        confirmed_medicine_name: null, // Must be confirmed by user
        generic_name: genericVal,
        strength: strengthVal,
        dosage_form: formVal,
        dosage: item.dosage_instructions.extracted_value,
        frequency: item.frequency.extracted_value,
        timing: item.timing.extracted_value,
        instructions: item.dosage_instructions.extracted_value,
        extraction_status: anyUncertain ? "unclear" : item.medicine_name.status,
        evidence_or_note:
          notes ||
          (anyUncertain
            ? "Unable to identify this information clearly. Please verify it with a qualified healthcare professional."
            : null),
        user_verified: false,
      };
    })
  );

  if (medicineRows.length > 0) {
    const { error: medInsertErr } = await auth.supabase
      .from("prescription_medicines")
      .insert(medicineRows);

    if (medInsertErr) {
      return NextResponse.json(
        { error: `Failed to save extracted medicines: ${medInsertErr.message}` },
        { status: 500 }
      );
    }
  }

  const parsedDate = isIsoDate(extracted.prescription_date.extracted_value)
    ? extracted.prescription_date.extracted_value
    : null;

  if (procRecord?.id) {
    await auth.supabase
      .from("prescription_processing")
      .update({
        model_name: aiResult.model,
        processing_status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", procRecord.id);
  }

  const { data: updatedPrescription, error: updateErr } = await auth.supabase
    .from("prescriptions")
    .update({
      doctor_name: extracted.doctor_name.extracted_value,
      clinic_name: extracted.clinic_name.extracted_value,
      prescription_date: parsedDate,
      extraction_status: "completed",
      verification_status: "needs_review",
    })
    .eq("id", prescription.id)
    .eq("user_id", auth.user.id)
    .select("*, prescription_medicines(*), prescription_processing(*)")
    .single();

  if (updateErr) {
    return NextResponse.json(
      { error: `Failed to finalize prescription: ${updateErr.message}` },
      { status: 500 }
    );
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    prescription_id: prescription.id,
    activity_type: "prescription_processed",
    description: `Extracted ${medicineRows.length} medicine line(s) using ${aiResult.model}. Pending human verification.`,
  });

  const enrichedMedicines = await attachVerifiedCheaperGenerics(
    auth.supabase,
    (updatedPrescription.prescription_medicines ?? []) as PrescriptionMedicine[]
  );

  const { data: signedData } = await auth.supabase.storage
    .from("prescription-images")
    .createSignedUrl(updatedPrescription.original_image_path, 3600);

  return NextResponse.json({
    prescription: {
      ...updatedPrescription,
      prescription_medicines: enrichedMedicines,
      signed_image_url: signedData?.signedUrl ?? null,
    },
    overall_notes: extracted.overall_notes,
  });
}
