import { describe, expect, it } from "vitest";
import { validateAndParseMedicineCsv } from "@/lib/medicines/csvImporter";

describe("Admin medicine CSV importer", () => {
  it("validates required headers and rejects incomplete CSVs", () => {
    const res = validateAndParseMedicineCsv({
      csvText: "brand_name,generic_name\nFoo,Bar",
      sourceName: "Test Source",
    });
    expect(res.headerError).toContain("Missing required CSV columns");
    expect(res.validRows).toHaveLength(0);
  });

  it("parses valid rows with optional prices and rejects duplicates or missing required values", () => {
    const csv = [
      "brand_name,generic_name,active_ingredients,strength,dosage_form,manufacturer,registration_number,pack_size,source_reference,price,currency,effective_date",
      "ValidBrand,Paracetamol,Paracetamol 500mg,500 mg,Tablet,Pharma A,REG-100,10 tablets,Ref-100,45,PKR,2026-05-01",
      "DupBrand,Paracetamol,Paracetamol 500mg,500 mg,Tablet,Pharma B,REG-100,10 tablets,Ref-101,40,PKR,2026-05-01",
      "MissingStrength,Ibuprofen,Ibuprofen,,Tablet,Pharma C,REG-102,10 tablets,Ref-102,,,",
      "BadPriceDate,Cetirizine,Cetirizine 10mg,10 mg,Tablet,Pharma D,REG-103,10 tablets,Ref-103,120,PKR,invalid-date",
    ].join("\n");

    const res = validateAndParseMedicineCsv({
      csvText: csv,
      sourceName: "Verified Dataset",
      updateExisting: true,
    });

    expect(res.headerError).toBeUndefined();
    expect(res.totalRows).toBe(4);
    expect(res.validRows).toHaveLength(1);
    expect(res.validRows[0].catalog.registration_number).toBe("REG-100");
    expect(res.validRows[0].price?.price).toBe(45);
    expect(res.rejectedRows).toHaveLength(3);
    expect(res.rejectedRows[0].reason).toContain("Duplicate registration_number");
    expect(res.rejectedRows[1].reason).toContain("Missing required value");
    expect(res.rejectedRows[2].reason).toContain("YYYY-MM-DD");
  });
});
