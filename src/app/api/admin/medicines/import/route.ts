import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase/server";
import { CsvImportPayloadSchema } from "@/lib/schemas/prescription";
import { validateAndParseMedicineCsv } from "@/lib/medicines/csvImporter";

const BATCH_SIZE = 100;

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (auth.profile?.role !== "admin") {
    return NextResponse.json(
      { error: "Administrator privileges required for catalog imports." },
      { status: 403 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SECRET_KEY is not configured on the server for administrative imports.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = CsvImportPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { data: existingRows, error: existingErr } = await adminClient
    .from("medicine_catalog")
    .select("id, registration_number");

  if (existingErr) {
    return NextResponse.json(
      { error: `Failed to inspect existing catalog: ${existingErr.message}` },
      { status: 500 }
    );
  }

  const existingByReg = new Map<string, string>();
  for (const row of existingRows ?? []) {
    existingByReg.set(String(row.registration_number).toUpperCase(), row.id);
  }

  const csvResult = validateAndParseMedicineCsv({
    csvText: parsed.data.csv_text,
    sourceName: parsed.data.source_name,
    sourceUrl: parsed.data.source_url ?? null,
    existingRegistrationNumbers: new Set(existingByReg.keys()),
    updateExisting: parsed.data.update_existing,
  });

  if (csvResult.headerError) {
    return NextResponse.json(
      { error: csvResult.headerError, report: csvResult },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  let insertedCount = 0;
  let updatedCount = 0;
  const dbRejected = [...csvResult.rejectedRows];

  // Fast batched upserts (handles 1,000+ rows in a few seconds instead of timing out)
  for (let start = 0; start < csvResult.validRows.length; start += BATCH_SIZE) {
    const chunk = csvResult.validRows.slice(start, start + BATCH_SIZE);
    const catalogPayloads = chunk.map((row) => ({
      ...row.catalog,
      source_updated_at: nowIso,
    }));

    const { data: upsertedRows, error: upsertErr } = await adminClient
      .from("medicine_catalog")
      .upsert(catalogPayloads, { onConflict: "registration_number" })
      .select("id, registration_number");

    if (upsertErr || !upsertedRows) {
      for (const row of chunk) {
        dbRejected.push({
          rowNumber: row.rowNumber,
          reason: `Database batch upsert rejected: ${
            upsertErr?.message ?? "Unknown error"
          }`,
          raw: {
            brand_name: row.catalog.brand_name,
            registration_number: row.catalog.registration_number,
          },
        });
      }
      continue;
    }

    const idByReg = new Map<string, string>();
    for (const u of upsertedRows) {
      idByReg.set(String(u.registration_number).toUpperCase(), u.id);
    }

    const pricePayloads: Array<{
      medicine_id: string;
      price: number;
      currency: string;
      pack_size: string;
      source_name: string;
      source_url: string | null;
      effective_date: string;
      last_verified_at: string;
    }> = [];

    for (const row of chunk) {
      const reg = row.catalog.registration_number.toUpperCase();
      if (existingByReg.has(reg)) {
        updatedCount++;
      } else {
        insertedCount++;
      }
      const medId = idByReg.get(reg);
      if (medId && row.price) {
        pricePayloads.push({
          medicine_id: medId,
          price: row.price.price,
          currency: row.price.currency,
          pack_size: row.price.pack_size,
          source_name: row.price.source_name,
          source_url: row.price.source_url,
          effective_date: row.price.effective_date,
          last_verified_at: nowIso,
        });
      }
    }

    if (pricePayloads.length > 0) {
      const { error: priceErr } = await adminClient
        .from("medicine_prices")
        .upsert(pricePayloads, {
          onConflict: "medicine_id,pack_size,source_name,effective_date",
        });

      if (priceErr) {
        dbRejected.push({
          rowNumber: chunk[0].rowNumber,
          reason: `Medicine batch saved, but price batch failed: ${priceErr.message}`,
          raw: { batchStartRow: String(chunk[0].rowNumber) },
        });
      }
    }
  }

  const syncStatus =
    dbRejected.length === 0
      ? "completed"
      : insertedCount + updatedCount > 0
      ? "partial"
      : "failed";

  await adminClient.from("medicine_data_sources").upsert(
    {
      source_name: parsed.data.source_name,
      source_url: parsed.data.source_url ?? null,
      source_type: parsed.data.source_type,
      permission_status: parsed.data.permission_status,
      last_sync_at: nowIso,
      sync_status: syncStatus,
    },
    { onConflict: "source_name" }
  );

  const { data: importRun } = await adminClient
    .from("medicine_import_runs")
    .insert({
      admin_user_id: auth.user.id,
      source_name: parsed.data.source_name,
      total_rows: csvResult.totalRows,
      inserted_count: insertedCount,
      updated_count: updatedCount,
      rejected_count: dbRejected.length,
      rejected_rows: dbRejected,
    })
    .select("*")
    .single();

  return NextResponse.json({
    report: {
      totalRows: csvResult.totalRows,
      insertedCount,
      updatedCount,
      rejectedCount: dbRejected.length,
      rejectedRows: dbRejected,
      importRun,
    },
  });
}
