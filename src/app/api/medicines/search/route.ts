import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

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

  return NextResponse.json({ medicines: data ?? [] });
}
