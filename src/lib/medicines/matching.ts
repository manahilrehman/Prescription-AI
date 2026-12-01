import type {
  MatchType,
  MedicineAlternativeMatch,
  MedicineCatalogItem,
  MedicinePrice,
} from "@/types/prescription";

function normalizeToken(val: string | null | undefined): string {
  return (val ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\b(tablets?|tabs?)\b/g, "tablet")
    .replace(/\b(capsules?|caps?)\b/g, "capsule")
    .replace(/\b(syrups?|suspensions?)\b/g, "oral_liquid")
    .replace(/\b(injections?|inj)\b/g, "injection")
    .trim();
}

function normalizeStrength(val: string | null | undefined): string {
  return (val ?? "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/milligrams?/g, "mg")
    .replace(/micrograms?/g, "mcg")
    .replace(/grams?/g, "g")
    .trim();
}

/**
 * Splits multi-ingredient compositions (e.g. "Amoxicillin 500mg + Clavulanic Acid 125mg")
 * into sorted normalized components so order differences don't break exact matching,
 * while different combination compositions are never falsely treated as equivalent.
 */
export function parseIngredients(activeIngredients: string | null | undefined): string[] {
  const raw = (activeIngredients ?? "").trim();
  if (!raw) return [];
  return raw
    .split(/[+,;/&]|\band\b/i)
    .map((part) => normalizeToken(part.replace(/\d+(\.\d+)?\s*(mg|mcg|g|ml|iu|%)/gi, "")))
    .filter(Boolean)
    .sort();
}

export function evaluateMedicineMatch(
  source: MedicineCatalogItem,
  candidate: MedicineCatalogItem
): { match_type: MatchType; reasons: string[] } {
  const reasons: string[] = [];

  const srcIngredients = parseIngredients(source.active_ingredients);
  const candIngredients = parseIngredients(candidate.active_ingredients);

  if (
    srcIngredients.length === 0 ||
    candIngredients.length === 0 ||
    !source.strength ||
    !candidate.strength ||
    !source.dosage_form ||
    !candidate.dosage_form
  ) {
    return {
      match_type: "insufficient_data",
      reasons: [
        "Incomplete active ingredient, strength, or dosage form data prevents reliable matching.",
      ],
    };
  }

  const sameCount = srcIngredients.length === candIngredients.length;
  const allExactIngredients =
    sameCount &&
    srcIngredients.every((ing, idx) => ing === candIngredients[idx]);

  if (!allExactIngredients) {
    const shared = srcIngredients.filter((ing) => candIngredients.includes(ing));
    if (shared.length > 0) {
      return {
        match_type: "partial_match",
        reasons: [
          `Shares ingredient(s) (${shared.join(", ")}) but combination composition differs. Not automatically equivalent.`,
        ],
      };
    }
    return {
      match_type: "not_equivalent",
      reasons: ["Active ingredients do not match."],
    };
  }

  // Exact ingredient list matches; now strictly verify strength, dosage form, release & route
  const sameStrength =
    normalizeStrength(source.strength) === normalizeStrength(candidate.strength);
  if (!sameStrength) {
    reasons.push(
      `Different strengths (${source.strength} vs ${candidate.strength}).`
    );
  }

  const sameForm =
    normalizeToken(source.dosage_form) === normalizeToken(candidate.dosage_form);
  if (!sameForm) {
    reasons.push(
      `Different dosage forms (${source.dosage_form} vs ${candidate.dosage_form}).`
    );
  }

  const srcRelease = normalizeToken(source.release_formulation);
  const candRelease = normalizeToken(candidate.release_formulation);
  const releaseMismatch =
    (srcRelease || candRelease) && srcRelease !== candRelease;
  if (releaseMismatch) {
    reasons.push(
      `Different release formulations (${source.release_formulation || "standard"} vs ${
        candidate.release_formulation || "standard"
      }).`
    );
  }

  const srcRoute = normalizeToken(source.route_of_administration);
  const candRoute = normalizeToken(candidate.route_of_administration);
  const routeMismatch = srcRoute && candRoute && srcRoute !== candRoute;
  if (routeMismatch) {
    reasons.push(
      `Different routes of administration (${source.route_of_administration} vs ${candidate.route_of_administration}).`
    );
  }

  if (!sameStrength || !sameForm || releaseMismatch || routeMismatch) {
    return {
      match_type: "not_equivalent",
      reasons,
    };
  }

  if (
    source.verification_status !== "verified" ||
    candidate.verification_status !== "verified"
  ) {
    return {
      match_type: "insufficient_data",
      reasons: [
        "Composition, strength, and form match, but one or both catalog entries are not yet marked verified.",
      ],
    };
  }

  return {
    match_type: "exact_composition_match",
    reasons: [
      "Exact active ingredient composition, strength, and dosage form match verified catalog records.",
    ],
  };
}

export function getLatestVerifiedPrice(
  prices: MedicinePrice[] | undefined
): MedicinePrice | null {
  if (!prices || prices.length === 0) return null;
  const sorted = [...prices].sort(
    (a, b) =>
      new Date(b.effective_date).getTime() -
      new Date(a.effective_date).getTime()
  );
  return sorted[0] ?? null;
}

export function compareVerifiedMedicines(
  source: MedicineCatalogItem,
  candidates: MedicineCatalogItem[]
): MedicineAlternativeMatch[] {
  const sourceLatestPrice = getLatestVerifiedPrice(source.medicine_prices);

  return candidates
    .filter((c) => c.id !== source.id)
    .map((candidate) => {
      const { match_type, reasons } = evaluateMedicineMatch(source, candidate);
      const candLatestPrice = getLatestVerifiedPrice(candidate.medicine_prices);

      const samePackSize =
        normalizeToken(source.pack_size) === normalizeToken(candidate.pack_size);

      const priceComparable = Boolean(
        match_type === "exact_composition_match" &&
          samePackSize &&
          sourceLatestPrice &&
          candLatestPrice &&
          sourceLatestPrice.currency === candLatestPrice.currency
      );

      let priceNote = "Verified price information is currently unavailable.";
      if (!candLatestPrice) {
        priceNote = "Verified price information is currently unavailable.";
      } else if (match_type !== "exact_composition_match") {
        priceNote =
          "Price comparison withheld because products are not an exact composition, strength, and form match.";
      } else if (!samePackSize) {
        priceNote = `Pack sizes differ (${source.pack_size} vs ${candidate.pack_size}); direct pack comparison is not valid.`;
      } else if (!sourceLatestPrice) {
        priceNote =
          "Reference medicine has no verified price record for direct comparison.";
      } else {
        priceNote = `Verified ${candLatestPrice.pack_size} price recorded from ${candLatestPrice.source_name}.`;
      }

      return {
        candidate,
        match_type,
        reasons,
        price_comparable: priceComparable,
        price_comparison_note: priceNote,
        latest_verified_price: candLatestPrice,
      };
    });
}
