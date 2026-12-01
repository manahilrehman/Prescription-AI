import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { searchLiveOfficialCatalog } from "@/lib/medicines/externalApis";
import type { MedicineCatalogItem } from "@/types/prescription";

export async function GET(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const dosageForm = searchParams.get("dosage_form")?.trim() || "";
  const verifiedOnly = searchParams.get("verified_only") === "true";

  let query = auth.supabase
    .from("medicine_catalog")
    .select("*, medicine_prices(*)")
    .order("brand_name", { ascending: true })
    .limit(50);

  if (q) {
    const safeQ = q.replace(/[%_,]/g, "");
    query = query.or(
      `brand_name.ilike.%${safeQ}%,generic_name.ilike.%${safeQ}%,active_ingredients.ilike.%${safeQ}%,registration_number.ilike.%${safeQ}%`
    );
  }

  if (dosageForm && dosageForm !== "All") {
    query = query.ilike("dosage_form", dosageForm);
  }

  if (verifiedOnly) {
    query = query.eq("verification_status", "verified");
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: `Failed to search medicine catalog: ${error.message}` },
      { status: 500 }
    );
  }

  const localResults = (data ?? []) as MedicineCatalogItem[];
  let liveResults: MedicineCatalogItem[] = [];

  if (q) {
    liveResults = await searchLiveOfficialCatalog({ query: q, dosageForm });
  } else if (localResults.length === 0) {
    // Automatically resolve live official records for the user's scanned medicines
    const { data: rxRows } = await auth.supabase
      .from("prescriptions")
      .select("prescription_medicines(generic_name, confirmed_medicine_name, extracted_name)")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    const uniqueTerms = new Set<string>();
    for (const rx of rxRows ?? []) {
      const meds =
        (rx.prescription_medicines as Array<{
          generic_name?: string | null;
          confirmed_medicine_name?: string | null;
          extracted_name?: string | null;
        }>) ?? [];
      for (const m of meds) {
        const term = (
          m.generic_name ||
          m.confirmed_medicine_name ||
          m.extracted_name ||
          ""
        ).trim();
        if (term && uniqueTerms.size < 4) {
          uniqueTerms.add(term);
        }
      }
    }

    if (uniqueTerms.size > 0) {
      const batches = await Promise.all(
        Array.from(uniqueTerms).map((term) =>
          searchLiveOfficialCatalog({ query: term, dosageForm })
        )
      );
      liveResults = batches.flat().slice(0, 24);
    }
  }

  const seenReg = new Set(
    localResults.map((item) => item.registration_number.toUpperCase())
  );
  const merged = [
    ...localResults,
    ...liveResults.filter(
      (item) => !seenReg.has(item.registration_number.toUpperCase())
    ),
  ];

  return NextResponse.json({ medicines: merged });
}
