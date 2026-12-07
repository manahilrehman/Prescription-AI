/**
 * BACKEND API: UPLOAD PRESCRIPTION IMAGE (POST /api/prescriptions/upload)
 * Validates JPG/PNG photo, uploads it to Supabase private storage bucket "prescription-images",
 * and saves the prescription record in PostgreSQL.
 */

import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const rawTitle = formData.get("title");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a prescription image file (JPG, JPEG, or PNG)." },
      { status: 400 }
    );
  }

  const normalizedType =
    file.type === "image/jpg" ? "image/jpeg" : file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return NextResponse.json(
      { error: "Unsupported file format. Only JPG, JPEG, and PNG are allowed." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File size must be between 1 byte and 10 MB." },
      { status: 400 }
    );
  }

  const ext = normalizedType === "image/png" ? "png" : "jpg";
  const prescriptionId = crypto.randomUUID();
  const storagePath = `${auth.user.id}/${prescriptionId}.${ext}`;
  const title =
    typeof rawTitle === "string" && rawTitle.trim().length > 0
      ? rawTitle.trim().slice(0, 200)
      : file.name.replace(/\.[^.]+$/, "").slice(0, 180) ||
        "Uploaded Prescription";

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const { error: uploadError } = await auth.supabase.storage
    .from("prescription-images")
    .upload(storagePath, buffer, {
      contentType: normalizedType,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      {
        error: `Failed to store image in private storage: ${uploadError.message}`,
      },
      { status: 500 }
    );
  }

  const { data: prescription, error: insertError } = await auth.supabase
    .from("prescriptions")
    .insert({
      id: prescriptionId,
      user_id: auth.user.id,
      title,
      original_image_path: storagePath,
      extraction_status: "pending",
      verification_status: "unverified",
    })
    .select("*")
    .single();

  if (insertError || !prescription) {
    // Roll back orphaned storage object cleanly
    await auth.supabase.storage
      .from("prescription-images")
      .remove([storagePath]);

    return NextResponse.json(
      {
        error: `Failed to create prescription record: ${
          insertError?.message ?? "Unknown database error"
        }`,
      },
      { status: 500 }
    );
  }

  await auth.supabase.from("activity_logs").insert({
    user_id: auth.user.id,
    prescription_id: prescription.id,
    activity_type: "prescription_uploaded",
    description: `Uploaded prescription image "${title}"`,
  });

  return NextResponse.json({ prescription }, { status: 201 });
}
