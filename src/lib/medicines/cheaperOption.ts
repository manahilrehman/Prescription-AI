import type { SupabaseClient } from "@supabase/supabase-js";
import {
  compareVerifiedMedicines,
  getLatestVerifiedPrice,
  parseIngredients,
} from "@/lib/medicines/matching";
import { findLiveVerifiedCheaperGeneric } from "@/lib/medicines/externalApis";
import type {
  CheaperGenericOption,
  MedicineCatalogItem,
  PrescriptionMedicine,
} from "@/types/prescription";

/**
 * Given a verified catalog item and candidate items, returns the lowest-priced
 * exact composition, strength, dosage form, and pack-size match ONLY when its
 * verified price is strictly lower than the source medicine's verified price.
 * Returns null otherwise (never fabricates savings or unverified equivalents).
 */
export function findVerifiedCheaperGeneric(
  source: MedicineCatalogItem,
  candidates: MedicineCatalogItem[]
): CheaperGenericOption | null {
  if (source.verification_status !== "verified") return null;

  const sourcePrice = getLatestVerifiedPrice(source.medicine_prices);
  if (!sourcePrice) return null;

  const matches = compareVerifiedMedicines(source, candidates).filter(
    (m) =>
      m.match_type === "exact_composition_match" &&
      m.price_comparable &&
      m.latest_verified_price !== null &&
      Number(m.latest_verified_price.price) < Number(sourcePrice.price)
  );

  if (matches.length === 0) return null;

  matches.sort(
    (a, b) =>
      Number(a.latest_verified_price!.price) -
      Number(b.latest_verified_price!.price)
  );

  const best = matches[0];
  const bestPrice = best.latest_verified_price!;

  return {
    medicine_id: best.candidate.id,
    brand_name: best.candidate.brand_name,
    generic_name: best.candidate.generic_name,
    strength: best.candidate.strength,
    dosage_form: best.candidate.dosage_form,
    pack_size: bestPrice.pack_size,
    manufacturer: best.candidate.manufacturer,
    price: Number(bestPrice.price),
    currency: bestPrice.currency,
    source_name: bestPrice.source_name,
    effective_date: bestPrice.effective_date,
    reference_brand_price: Number(sourcePrice.price),
    reference_currency: sourcePrice.currency,
  };
}

export async function attachVerifiedCheaperGenerics(
  supabase: SupabaseClient,
  medicines: PrescriptionMedicine[]
): Promise<PrescriptionMedicine[]> {
  if (!medicines || medicines.length === 0) return [];

  return Promise.all(
    medicines.map(async (med) => {
      let sourceItem: MedicineCatalogItem | null = null;

      if (med.medicine_id) {
        const { data } = await supabase
          .from("medicine_catalog")
          .select("*, medicine_prices(*)")
          .eq("id", med.medicine_id)
          .eq("verification_status", "verified")
          .maybeSingle();
        sourceItem = (data as MedicineCatalogItem | null) ?? null;
      } else {
        const lookupName = (
          med.confirmed_medicine_name ||
          med.extracted_name ||
          ""
        ).trim();
        if (lookupName) {
          const { data } = await supabase
            .from("medicine_catalog")
            .select("*, medicine_prices(*)")
            .ilike("brand_name", lookupName)
            .eq("verification_status", "verified")
            .limit(1)
            .maybeSingle();
          sourceItem = (data as MedicineCatalogItem | null) ?? null;
        }
      }

      if (!sourceItem) {
        const liveCheaper = await findLiveVerifiedCheaperGeneric({
          medicineName: med.confirmed_medicine_name || med.extracted_name,
          genericName: med.generic_name,
          strength: med.strength,
          dosageForm: med.dosage_form,
        });
        return { ...med, cheaper_generic_option: liveCheaper };
      }

      const ingredients = parseIngredients(sourceItem.active_ingredients);
      if (ingredients.length === 0) {
        return { ...med, cheaper_generic_option: null };
      }

      const firstIng = ingredients[0].replace(/[%_,]/g, "");
      const { data: candidates } = await supabase
        .from("medicine_catalog")
        .select("*, medicine_prices(*)")
        .ilike("active_ingredients", `%${firstIng}%`)
        .eq("verification_status", "verified")
        .neq("id", sourceItem.id)
        .limit(40);

      const cheaper =
        findVerifiedCheaperGeneric(
          sourceItem,
          (candidates ?? []) as MedicineCatalogItem[]
        ) ??
        (await findLiveVerifiedCheaperGeneric({
          medicineName: med.confirmed_medicine_name || med.extracted_name,
          genericName: med.generic_name || sourceItem.generic_name,
          strength: med.strength || sourceItem.strength,
          dosageForm: med.dosage_form || sourceItem.dosage_form,
        }));

      return {
        ...med,
        cheaper_generic_option: cheaper,
      };
    })
  );
}
