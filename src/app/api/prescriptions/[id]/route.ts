import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { PrescriptionPatchSchema } from "@/lib/schemas/prescription";
import { attachVerifiedCheaperGenerics } from "@/lib/medicines/cheaperOption";
import type { PrescriptionMedicine } from "@/types/prescription";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const { data: prescription, error } = await auth.supabase
    .from("prescriptions")
    .select("*, prescription_medicines(*), prescription_processing(*)")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `Database error: ${error.message}` },
      { status: 500 }
    );
  }

  if (!prescription) {
    return NextResponse.json(
      { error: "Prescription not found or access denied." },
      { status: 404 }
    );
  }

  // Create short-lived signed URL for private prescription image
  const { data: signedData } = await auth.supabase.storage
    .from("prescription-images")
    .createSignedUrl(prescription.original_image_path, 3600);

  const enrichedMedicines = await attachVerifiedCheaperGenerics(
    auth.supabase,
    (prescription.prescription_medicines ?? []) as PrescriptionMedicine[]
  );

  return NextResponse.json({
    prescription: {
      ...prescription,
      prescription_medicines: enrichedMedicines,
      signed_image_url: signedData?.signedUrl ?? null,
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = PrescriptionPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("prescriptions")
    .select("id, user_id, title")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json(
      { error: "Prescription not found or access denied." },
      { status: 404 }
    );
  }

  // Update individual medicine rows owned by this prescription
  if (parsed.data.medicines && parsed.data.medicines.length > 0) {
    for (const med of parsed.data.medicines) {
      const updateFields: Record<string, unknown> = {};
      if (med.confirmed_medicine_name !== undefined) {
        updateFields.confirmed_medicine_name = med.confirmed_medicine_name;
      }
      if (med.generic_name !== undefined) {
        updateFields.generic_name = med.generic_name;
      }
      if (med.strength !== undefined) updateFields.strength = med.strength;
      if (med.dosage_form !== undefined) {
        updateFields.dosage_form = med.dosage_form;
      }
      if (med.dosage !== undefined) updateFields.dosage = med.dosage;
      if (med.frequency !== undefined) updateFields.frequency = med.frequency;
      if (med.timing !== undefined) updateFields.timing = med.timing;
      if (med.instructions !== undefined) {
        updateFields.instructions = med.instructions;
      }
      if (med.user_verified !== undefined) {
        updateFields.user_verified = med.user_verified;
        if (med.user_verified) {
          updateFields.extraction_status = "user_edited";
        }
      }

      if (Object.keys(updateFields).length > 0) {
        const { error: medErr } = await auth.supabase
          .from("prescription_medicines")
          .update(updateFields)
          .eq("id", med.id)
          .eq("prescription_id", existing.id);

        if (medErr) {
          return NextResponse.json(
            { error: `Failed to update medicine entry: ${medErr.message}` },
            { status: 500 }
          );
        }
      }
    }
  }

  // Check if all medicine rows are now verified if user requested confirmation
  let nextVerificationStatus: "unverified" | "needs_review" | "verified" | undefined;
  if (parsed.data.confirm_verification !== undefined) {
    if (parsed.data.confirm_verification) {
      const { data: medRows } = await auth.supabase
        .from("prescription_medicines")
        .select("id, user_verified")
        .eq("prescription_id", existing.id);

      const allVerified =
        (medRows ?? []).length > 0 &&
        (medRows ?? []).every((row) => row.user_verified === true);

      if (!allVerified) {
        return NextResponse.json(
          {
            error:
              "Every medicine entry must be explicitly verified before marking the prescription verified.",
          },
          { status: 400 }
        );
      }
      nextVerificationStatus = "verified";
    } else {
      nextVerificationStatus = "needs_review";
    }
  }

  const rxUpdate: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) rxUpdate.title = parsed.data.title;
  if (parsed.data.doctor_name !== undefined) {
    rxUpdate.doctor_name = parsed.data.doctor_name;
  }
  if (parsed.data.clinic_name !== undefined) {
    rxUpdate.clinic_name = parsed.data.clinic_name;
  }
  if (parsed.data.prescription_date !== undefined) {
    rxUpdate.prescription_date = parsed.data.prescription_date;
  }
  if (nextVerificationStatus) {
    rxUpdate.verification_status = nextVerificationStatus;
  }

  if (Object.keys(rxUpdate).length > 0) {
    const { error: rxErr } = await auth.supabase
      .from("prescriptions")
      .update(rxUpdate)
      .eq("id", existing.id)
      .eq("user_id", auth.user.id);

    if (rxErr) {
      return NextResponse.json(
        { error: `Failed to update prescription: ${rxErr.message}` },
        { status: 500 }
      );
    }
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    prescription_id: existing.id,
    activity_type:
      nextVerificationStatus === "verified"
        ? "prescription_verified"
        : "prescription_updated",
    description:
      nextVerificationStatus === "verified"
        ? `User verified prescription "${parsed.data.title ?? existing.title}"`
        : `Updated prescription "${parsed.data.title ?? existing.title}"`,
  });

  const { data: refreshed } = await auth.supabase
    .from("prescriptions")
    .select("*, prescription_medicines(*), prescription_processing(*)")
    .eq("id", existing.id)
    .eq("user_id", auth.user.id)
    .single();

  return NextResponse.json({ prescription: refreshed });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("prescriptions")
    .select("id, title, original_image_path")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json(
      { error: "Prescription not found or access denied." },
      { status: 404 }
    );
  }

  if (existing.original_image_path) {
    await auth.supabase.storage
      .from("prescription-images")
      .remove([existing.original_image_path]);
  }

  const { error: deleteErr } = await auth.supabase
    .from("prescriptions")
    .delete()
    .eq("id", existing.id)
    .eq("user_id", auth.user.id);

  if (deleteErr) {
    return NextResponse.json(
      { error: `Failed to delete prescription: ${deleteErr.message}` },
      { status: 500 }
    );
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    prescription_id: null,
    activity_type: "prescription_deleted",
    description: `Deleted prescription "${existing.title}"`,
  });

  return NextResponse.json({ deleted: true, id: existing.id });
}
