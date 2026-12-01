import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  compareVerifiedMedicines,
  parseIngredients,
} from "@/lib/medicines/matching";
import { getLiveMedicineWithAlternatives } from "@/lib/medicines/externalApis";
import type { MedicineCatalogItem } from "@/types/prescription";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (id.startsWith("nadac:") || id.startsWith("fda:")) {
    const live = await getLiveMedicineWithAlternatives(decodeURIComponent(id));
    if (!live) {
      return NextResponse.json(
        { error: "Medicine record could not be resolved from official registries." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      source: live.source,
      alternatives: live.alternatives,
      disclaimer:
        "Informational comparison only (live CMS NADAC & openFDA data). Never substitute or alter a prescribed medicine without confirmation from a qualified doctor or licensed pharmacist.",
    });
  }
  const { data: source, error: sourceErr } = await auth.supabase
    .from("medicine_catalog")
    .select("*, medicine_prices(*)")
    .eq("id", id)
    .maybeSingle();

  if (sourceErr) {
    return NextResponse.json(
      { error: `Database error: ${sourceErr.message}` },
      { status: 500 }
    );
  }

  if (!source) {
    return NextResponse.json(
      { error: "Source medicine not found in catalog." },
      { status: 404 }
    );
  }

  const ingredients = parseIngredients(source.active_ingredients);
  if (ingredients.length === 0) {
    return NextResponse.json({
      source,
      alternatives: [],
      disclaimer:
        "Insufficient ingredient data for reliable matching. Consult a qualified doctor or licensed pharmacist.",
    });
  }

  const firstIngredient = ingredients[0].replace(/[%_,]/g, "");
  const { data: candidates, error: candErr } = await auth.supabase
    .from("medicine_catalog")
    .select("*, medicine_prices(*)")
    .ilike("active_ingredients", `%${firstIngredient}%`)
    .neq("id", source.id)
    .limit(40);

  if (candErr) {
    return NextResponse.json(
      { error: `Failed to evaluate alternatives: ${candErr.message}` },
      { status: 500 }
    );
  }

  const alternatives = compareVerifiedMedicines(
    source as MedicineCatalogItem,
    (candidates ?? []) as MedicineCatalogItem[]
  );

  return NextResponse.json({
    source,
    alternatives,
    disclaimer:
      "Informational comparison only. Never substitute or alter a prescribed medicine without confirmation from a qualified doctor or licensed pharmacist.",
  });
}
