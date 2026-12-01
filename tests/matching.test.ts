import { describe, expect, it } from "vitest";
import {
  compareVerifiedMedicines,
  evaluateMedicineMatch,
  parseIngredients,
} from "@/lib/medicines/matching";
import { findVerifiedCheaperGeneric } from "@/lib/medicines/cheaperOption";
import {
  extractCoreIngredientFromDescription,
  normalizeIngredientForUsCatalog,
} from "@/lib/medicines/externalApis";
import type { MedicineCatalogItem } from "@/types/prescription";

function makeItem(
  overrides: Partial<MedicineCatalogItem>
): MedicineCatalogItem {
  return {
    id: "med-base",
    brand_name: "TestBrand",
    generic_name: "TestGeneric",
    active_ingredients: "Amoxicillin 500mg + Clavulanic Acid 125mg",
    strength: "625 mg",
    dosage_form: "Tablet",
    release_formulation: null,
    route_of_administration: "Oral",
    manufacturer: "Test Pharma",
    registration_number: "REG-001",
    pack_size: "6 tablets",
    source_name: "Authorized Test Registry",
    source_reference: "Ref-1",
    source_url: null,
    source_updated_at: null,
    verification_status: "verified",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("Medicine matching & verified price comparison", () => {
  it("parses multi-ingredient combinations deterministically regardless of order", () => {
    const a = parseIngredients("Clavulanic Acid 125mg + Amoxicillin 500mg");
    const b = parseIngredients("Amoxicillin 500 mg + Clavulanic Acid 125 mg");
    expect(a).toEqual(b);
    expect(a).toEqual(["amoxicillin", "clavulanic acid"]);
  });

  it("identifies exact composition, strength, and dosage form matches", () => {
    const src = makeItem({ id: "1" });
    const cand = makeItem({
      id: "2",
      brand_name: "AltBrand",
      registration_number: "REG-002",
    });
    const result = evaluateMedicineMatch(src, cand);
    expect(result.match_type).toBe("exact_composition_match");
  });

  it("rejects equivalence when strengths or dosage forms differ", () => {
    const src = makeItem({ id: "1", strength: "625 mg", dosage_form: "Tablet" });
    const diffStrength = makeItem({ id: "2", strength: "1000 mg" });
    const diffForm = makeItem({ id: "3", dosage_form: "Suspension" });

    expect(evaluateMedicineMatch(src, diffStrength).match_type).toBe(
      "not_equivalent"
    );
    expect(evaluateMedicineMatch(src, diffForm).match_type).toBe(
      "not_equivalent"
    );
  });

  it("rejects equivalence when release formulations differ", () => {
    const src = makeItem({
      id: "1",
      active_ingredients: "Metformin",
      strength: "500 mg",
      release_formulation: "Immediate Release",
    });
    const xr = makeItem({
      id: "2",
      active_ingredients: "Metformin",
      strength: "500 mg",
      release_formulation: "Extended Release",
    });
    expect(evaluateMedicineMatch(src, xr).match_type).toBe("not_equivalent");
  });

  it("marks partial overlap in combination medicines as partial_match", () => {
    const combo = makeItem({
      id: "1",
      active_ingredients: "Amoxicillin + Clavulanic Acid",
    });
    const single = makeItem({
      id: "2",
      active_ingredients: "Amoxicillin",
    });
    expect(evaluateMedicineMatch(combo, single).match_type).toBe("partial_match");
  });

  it("marks unverified catalog records as insufficient_data", () => {
    const src = makeItem({ id: "1", verification_status: "verified" });
    const unverified = makeItem({ id: "2", verification_status: "unverified" });
    expect(evaluateMedicineMatch(src, unverified).match_type).toBe(
      "insufficient_data"
    );
  });

  it("allows price comparison only for exact match with matching pack sizes and verified prices", () => {
    const src = makeItem({
      id: "1",
      pack_size: "6 tablets",
      medicine_prices: [
        {
          id: "p1",
          medicine_id: "1",
          price: 500,
          currency: "PKR",
          pack_size: "6 tablets",
          source_name: "Official Price List",
          source_url: null,
          effective_date: "2026-06-01",
          last_verified_at: "2026-06-01T00:00:00Z",
          created_at: "2026-06-01T00:00:00Z",
        },
      ],
    });

    const samePack = makeItem({
      id: "2",
      pack_size: "6 tablets",
      medicine_prices: [
        {
          id: "p2",
          medicine_id: "2",
          price: 320,
          currency: "PKR",
          pack_size: "6 tablets",
          source_name: "Official Price List",
          source_url: null,
          effective_date: "2026-06-01",
          last_verified_at: "2026-06-01T00:00:00Z",
          created_at: "2026-06-01T00:00:00Z",
        },
      ],
    });

    const diffPack = makeItem({
      id: "3",
      pack_size: "12 tablets",
      medicine_prices: [
        {
          id: "p3",
          medicine_id: "3",
          price: 600,
          currency: "PKR",
          pack_size: "12 tablets",
          source_name: "Official Price List",
          source_url: null,
          effective_date: "2026-06-01",
          last_verified_at: "2026-06-01T00:00:00Z",
          created_at: "2026-06-01T00:00:00Z",
        },
      ],
    });

    const results = compareVerifiedMedicines(src, [samePack, diffPack]);
    expect(results[0].price_comparable).toBe(true);
    expect(results[1].price_comparable).toBe(false);
  });

  it("returns verified cheaper generic only when comparable and strictly cheaper, otherwise null", () => {
    const src = makeItem({
      id: "1",
      brand_name: "Augmentin",
      generic_name: "Co-Amoxiclav",
      pack_size: "6 tablets",
      medicine_prices: [
        {
          id: "p1",
          medicine_id: "1",
          price: 520,
          currency: "PKR",
          pack_size: "6 tablets",
          source_name: "Verified Price List",
          source_url: null,
          effective_date: "2026-06-01",
          last_verified_at: "2026-06-01T00:00:00Z",
          created_at: "2026-06-01T00:00:00Z",
        },
      ],
    });

    const expensiveGeneric = makeItem({
      id: "2",
      brand_name: "ExpBrand",
      pack_size: "6 tablets",
      medicine_prices: [
        {
          id: "p2",
          medicine_id: "2",
          price: 560,
          currency: "PKR",
          pack_size: "6 tablets",
          source_name: "Verified Price List",
          source_url: null,
          effective_date: "2026-06-01",
          last_verified_at: "2026-06-01T00:00:00Z",
          created_at: "2026-06-01T00:00:00Z",
        },
      ],
    });

    expect(findVerifiedCheaperGeneric(src, [expensiveGeneric])).toBeNull();

    const cheaperGeneric = makeItem({
      id: "3",
      brand_name: "Calamox",
      generic_name: "Co-Amoxiclav",
      pack_size: "6 tablets",
      medicine_prices: [
        {
          id: "p3",
          medicine_id: "3",
          price: 310,
          currency: "PKR",
          pack_size: "6 tablets",
          source_name: "Verified Price List",
          source_url: null,
          effective_date: "2026-06-01",
          last_verified_at: "2026-06-01T00:00:00Z",
          created_at: "2026-06-01T00:00:00Z",
        },
      ],
    });

    const found = findVerifiedCheaperGeneric(src, [
      expensiveGeneric,
      cheaperGeneric,
    ]);
    expect(found).not.toBeNull();
    expect(found?.brand_name).toBe("Calamox");
    expect(found?.price).toBe(310);
  });

  it("normalizes common INN active ingredient names to USAN equivalents", () => {
    expect(normalizeIngredientForUsCatalog("Paracetamol")).toBe("acetaminophen");
    expect(normalizeIngredientForUsCatalog("Salbutamol")).toBe("albuterol");
    expect(normalizeIngredientForUsCatalog("Pregabalin")).toBe("pregabalin");
    expect(
      extractCoreIngredientFromDescription("8 HOUR ACETAMINOPHEN ER 650 MG")
    ).toBe("acetaminophen");
    expect(
      extractCoreIngredientFromDescription("PREGABALIN 100 MG CAPSULE")
    ).toBe("pregabalin");
  });
});
