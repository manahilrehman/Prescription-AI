import type {
  CheaperGenericOption,
  MedicineAlternativeMatch,
  MedicineCatalogItem,
  MedicinePrice,
} from "@/types/prescription";
import { compareVerifiedMedicines } from "@/lib/medicines/matching";

const DEFAULT_NADAC_DATASET_ID = "fbb83258-11c7-47f5-8b18-5f8e79f7e704";
const NADAC_SEARCH_URL =
  "https://data.medicaid.gov/api/1/search?fulltext=NADAC%202026";
const OPENFDA_NDC_URL = "https://api.fda.gov/drug/ndc.json";

const INN_TO_USAN_MAP: Record<string, string> = {
  paracetamol: "acetaminophen",
  salbutamol: "albuterol",
  adrenaline: "epinephrine",
  noradrenaline: "norepinephrine",
  lignocaine: "lidocaine",
  frusemide: "furosemide",
  glibenclamide: "glyburide",
  bendrofluazide: "bendroflumethiazide",
  chlorthalidone: "chlorthalidone",
  "amoxicillin + clavulanic acid": "amoxicillin and clavulanate",
  "co-amoxiclav": "amoxicillin and clavulanate",
};

interface NadacRow {
  ndc: string;
  ndc_description: string;
  nadac_per_unit: string;
  effective_date: string;
  pricing_unit: string;
  classification_for_rate_setting: string;
  corresponding_generic_drug_nadac_per_unit?: string | null;
  corresponding_generic_drug_effective_date?: string | null;
  as_of_date?: string | null;
}

interface OpenFdaNdcResult {
  product_ndc?: string;
  brand_name?: string;
  generic_name?: string;
  labeler_name?: string;
  dosage_form?: string;
  route?: string[];
  active_ingredients?: Array<{ name?: string; strength?: string }>;
  packaging?: Array<{ package_ndc?: string; description?: string }>;
}

let cachedDatasetId: { id: string; expiresAt: number } | null = null;

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 6000
): Promise<T | null> {
  const controller = new AbortController();
  const handle = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(handle);
  }
}

export function normalizeIngredientForUsCatalog(
  rawIngredient: string | null | undefined
): string {
  const cleaned = (rawIngredient ?? "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  if (INN_TO_USAN_MAP[cleaned]) {
    return INN_TO_USAN_MAP[cleaned];
  }
  for (const [inn, usan] of Object.entries(INN_TO_USAN_MAP)) {
    if (cleaned.includes(inn)) {
      return usan;
    }
  }
  return cleaned;
}

function normalizeStrengthToken(val: string | null | undefined): string {
  return (val ?? "")
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/\s+/g, "")
    .replace(/milligrams?/g, "mg")
    .replace(/micrograms?/g, "mcg")
    .replace(/grams?/g, "g")
    .trim();
}

function normalizeFormToken(val: string | null | undefined): string {
  const lower = (val ?? "").toLowerCase();
  if (!lower) return "";
  if (/\b(tabs?|tablets?)\b/.test(lower)) return "tablet";
  if (/\b(caps?|capsules?|softgels?)\b/.test(lower)) return "capsule";
  if (/\b(syrups?|suspensions?|solutions?|liquids?|elixirs?)\b/.test(lower)) {
    return "oral_liquid";
  }
  if (/\b(inj|injections?|vials?|ampoules?)\b/.test(lower)) return "injection";
  if (/\b(creams?|ointments?|gels?)\b/.test(lower)) return "topical";
  if (/\bdrops?\b/.test(lower)) return "drops";
  return lower.split(/[,\s]+/)[0] ?? "";
}

function parseStrengthFromDescription(desc: string): string {
  const match = desc.match(
    /\b\d[\d,]*(?:\.\d+)?(?:\s*-\s*\d[\d,]*(?:\.\d+)?)?\s*(?:MG\/?\d*\s*ML|MCG\/?\d*\s*ML|MG|MCG|GM|G|IU|MEQ|%)(?:\/\d*\s*(?:ML|GM|G))?\b/i
  );
  return match ? match[0].replace(/\s+/g, " ").trim() : "Standard";
}

function parseFormFromDescription(desc: string): string {
  const upper = desc.toUpperCase();
  if (/\bCAPS?(ULE)?S?\b/.test(upper)) return "Capsule";
  if (/\bTABS?(LET)?S?\b/.test(upper)) return "Tablet";
  if (/\bSUSP(ENSION)?\b/.test(upper)) return "Suspension";
  if (/\bSOLN|SOLUTION\b/.test(upper)) return "Solution";
  if (/\bSYRUP\b/.test(upper)) return "Syrup";
  if (/\bINJ(ECTION)?|VIAL\b/.test(upper)) return "Injection";
  if (/\bCREAM\b/.test(upper)) return "Cream";
  if (/\bOINT(MENT)?\b/.test(upper)) return "Ointment";
  if (/\bDROPS?\b/.test(upper)) return "Drops";
  return "Dosage unit";
}

function parseNamePrefixFromDescription(desc: string): string {
  const idx = desc.search(
    /\b\d[\d,]*(?:\.\d+)?\s*(?:MG|MCG|GM|G|IU|MEQ|%)\b/i
  );
  const raw = idx > 0 ? desc.slice(0, idx) : desc;
  return raw
    .replace(/\b(ER|XR|SR|DR|CR|HCL|SODIUM|POTASSIUM)\b/gi, (m) => m)
    .replace(/\s+/g, " ")
    .trim();
}

export function extractCoreIngredientFromDescription(
  descOrPrefix: string
): string {
  const prefix = parseNamePrefixFromDescription(descOrPrefix);
  const cleaned = prefix
    .replace(
      /\b(\d+\s*(?:HR|HOUR|DAY)S?|ER|XR|SR|DR|CR|EC|IR|XL|LA|HCL|SODIUM|POTASSIUM|CALCIUM|MALEATE|SUCCINATE|TARTRATE|HYDROCHLORIDE|EXTRA|REGULAR|STRENGTH|STR|ADULT|CHILDRENS|CHILD|INFANT|PAIN|RELIEF|MAX|MAXIMUM|TABLETS?|TABS?|CAPSULES?|CAPS?|CAPLETS?|ORAL|SOLUTION|SYRUP|SUSPENSION)\b/gi,
      " "
    )
    .replace(/\b\d+\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const usan = normalizeIngredientForUsCatalog(cleaned);
  return usan || cleaned.toLowerCase() || prefix.toLowerCase();
}

function formatNdcProductCandidates(ndc11: string): string[] {
  const d = ndc11.replace(/\D/g, "");
  if (d.length !== 11) return [];
  return [
    `${d.slice(0, 5)}-${d.slice(5, 9)}`, // standard 5-4 (e.g. 46122-0062)
    `${d.slice(1, 5)}-${d.slice(5, 9)}`, // 4-4 (leading zero stripped)
    `${d.slice(0, 5)}-${d.slice(6, 9)}`, // 5-3 (middle zero stripped)
  ];
}

function formatPricingUnitLabel(unit: string | null | undefined): string {
  const u = (unit ?? "EA").toUpperCase();
  if (u === "ML") return "per mL";
  if (u === "GM") return "per gram";
  return "per unit";
}

async function resolveLatestNadacDatasetId(): Promise<string> {
  if (cachedDatasetId && Date.now() < cachedDatasetId.expiresAt) {
    return cachedDatasetId.id;
  }

  const data = await fetchJsonWithTimeout<{
    results?:
      | Array<{ identifier?: string; title?: string }>
      | Record<string, { identifier?: string; title?: string }>;
  }>(NADAC_SEARCH_URL, 4500);

  const list = Array.isArray(data?.results)
    ? data.results
    : Object.values(data?.results ?? {});

  const picked =
    list.find((item) =>
      /^NADAC \(National Average Drug Acquisition Cost\) 202[5-9]$/i.test(
        item.title ?? ""
      )
    ) ?? list[0];

  const id = picked?.identifier || DEFAULT_NADAC_DATASET_ID;
  cachedDatasetId = { id, expiresAt: Date.now() + 12 * 60 * 60 * 1000 };
  return id;
}

async function queryNadacByDescription(
  datasetId: string,
  term: string,
  limit = 40
): Promise<NadacRow[]> {
  const clean = term.replace(/[%_'"]/g, " ").trim().toUpperCase();
  if (clean.length < 3) return [];
  const url =
    `https://data.medicaid.gov/api/1/datastore/query/${encodeURIComponent(
      datasetId
    )}/0?conditions[0][property]=ndc_description&conditions[0][operator]=LIKE&conditions[0][value]=` +
    encodeURIComponent(`%${clean}%`) +
    `&limit=${limit}`;
  const res = await fetchJsonWithTimeout<{ results?: NadacRow[] }>(url, 6000);
  return res?.results ?? [];
}

async function queryNadacByNdc(
  datasetId: string,
  ndc: string
): Promise<NadacRow[]> {
  const digits = ndc.replace(/\D/g, "");
  if (!digits) return [];
  const url = `https://data.medicaid.gov/api/1/datastore/query/${encodeURIComponent(
    datasetId
  )}/0?conditions[0][property]=ndc&conditions[0][operator]=%3D&conditions[0][value]=${encodeURIComponent(
    digits
  )}&limit=5`;
  const res = await fetchJsonWithTimeout<{ results?: NadacRow[] }>(url, 5500);
  return res?.results ?? [];
}

async function queryOpenFdaNdc(
  searchExpr: string,
  limit = 20
): Promise<OpenFdaNdcResult[]> {
  const url = `${OPENFDA_NDC_URL}?search=${encodeURIComponent(
    searchExpr
  )}&limit=${limit}`;
  const res = await fetchJsonWithTimeout<{ results?: OpenFdaNdcResult[] }>(
    url,
    5500
  );
  return res?.results ?? [];
}

function nadacRowToCatalogItem(
  row: NadacRow,
  activeIngredientHint?: string,
  manufacturerHint?: string
): MedicineCatalogItem {
  const desc = row.ndc_description || "Medication";
  const parsedName = parseNamePrefixFromDescription(desc) || desc;
  const parsedStrength = parseStrengthFromDescription(desc);
  const parsedForm = parseFormFromDescription(desc);
  const unitPrice = Number(row.nadac_per_unit);
  const packLabel = formatPricingUnitLabel(row.pricing_unit);
  const nowIso = new Date().toISOString();
  const effectiveDate = row.effective_date || row.as_of_date || nowIso.slice(0, 10);

  const priceRow: MedicinePrice | null =
    Number.isFinite(unitPrice) && unitPrice > 0
      ? {
          id: `nadac-price-${row.ndc}`,
          medicine_id: `nadac:${row.ndc}`,
          price: unitPrice,
          currency: "USD",
          pack_size: packLabel,
          source_name: "CMS NADAC 2026",
          source_url: "https://data.medicaid.gov",
          effective_date: effectiveDate,
          last_verified_at: nowIso,
          created_at: nowIso,
        }
      : null;

  const isBrand = row.classification_for_rate_setting === "B";
  const genericDisplay = activeIngredientHint
    ? activeIngredientHint
    : parsedName;

  return {
    id: `nadac:${row.ndc}`,
    brand_name: isBrand ? parsedName : `${parsedName} (Generic)`,
    generic_name: genericDisplay,
    active_ingredients: activeIngredientHint
      ? `${activeIngredientHint} ${parsedStrength}`
      : `${parsedName} ${parsedStrength}`,
    strength: parsedStrength,
    dosage_form: parsedForm,
    release_formulation: /\b(ER|XR|SR|EXTENDED)\b/i.test(desc)
      ? "Extended Release"
      : null,
    route_of_administration: null,
    manufacturer: manufacturerHint || "CMS NADAC Registered Product",
    registration_number: `NDC-${row.ndc}`,
    pack_size: packLabel,
    source_name: "CMS NADAC 2026",
    source_reference: `NDC ${row.ndc}`,
    source_url: "https://data.medicaid.gov",
    source_updated_at: row.as_of_date || nowIso,
    verification_status: "verified",
    created_at: nowIso,
    updated_at: nowIso,
    medicine_prices: priceRow ? [priceRow] : [],
  };
}

function fdaResultToCatalogItem(item: OpenFdaNdcResult): MedicineCatalogItem {
  const nowIso = new Date().toISOString();
  const ndc = item.product_ndc || "UNLISTED";
  const ingredients = (item.active_ingredients ?? [])
    .map((ing) => `${ing.name ?? ""} ${ing.strength ?? ""}`.trim())
    .filter(Boolean)
    .join(" + ");
  const strength =
    (item.active_ingredients ?? [])
      .map((ing) => ing.strength ?? "")
      .filter(Boolean)
      .join(" / ") || "Standard";
  const packDesc = item.packaging?.[0]?.description || "Standard Pack";

  return {
    id: `fda:${ndc}`,
    brand_name: item.brand_name || item.generic_name || "FDA Listed Product",
    generic_name: item.generic_name || "Not listed",
    active_ingredients: ingredients || item.generic_name || "Not listed",
    strength,
    dosage_form: item.dosage_form || "Dosage unit",
    release_formulation: null,
    route_of_administration: item.route?.[0] ?? null,
    manufacturer: item.labeler_name || "FDA Registered Labeler",
    registration_number: `NDC-${ndc}`,
    pack_size: packDesc,
    source_name: "openFDA NDC Directory",
    source_reference: `Product NDC ${ndc}`,
    source_url: "https://open.fda.gov/apis/drug/ndc/",
    source_updated_at: nowIso,
    verification_status: "verified",
    created_at: nowIso,
    updated_at: nowIso,
    medicine_prices: [],
  };
}

function extractSingleIngredientBrands(
  fdaRows: OpenFdaNdcResult[],
  targetIngredient: string
): { brandNames: string[]; canonicalGeneric: string } {
  const brandSet = new Set<string>();
  let canonicalGeneric = targetIngredient;
  const targetUpper = targetIngredient.toUpperCase();

  for (const row of fdaRows) {
    const ings = row.active_ingredients ?? [];
    if (ings.length !== 1) continue;
    const ingName = (ings[0]?.name ?? "").toUpperCase();
    if (!ingName.includes(targetUpper) && !targetUpper.includes(ingName)) {
      continue;
    }
    if (row.generic_name) {
      canonicalGeneric = row.generic_name;
    }
    const brand = row.brand_name?.trim();
    if (
      brand &&
      brand.toUpperCase() !== ingName &&
      !brand.toUpperCase().includes(targetUpper) &&
      brand.length >= 3 &&
      brand.length <= 28
    ) {
      brandSet.add(brand.replace(/[^\w\s-]/g, "").trim());
    }
  }

  return {
    brandNames: Array.from(brandSet).slice(0, 3),
    canonicalGeneric,
  };
}

/**
 * Queries official CMS NADAC + openFDA NDC Directory in real time for a scanned
 * medicine and returns a verified lower-priced generic ONLY when an exact
 * active-ingredient, strength, dosage-form, and pricing-unit match exists with
 * a strictly lower verified NADAC price than a matching brand product.
 */
export async function findLiveVerifiedCheaperGeneric(params: {
  medicineName: string | null | undefined;
  genericName: string | null | undefined;
  strength: string | null | undefined;
  dosageForm: string | null | undefined;
}): Promise<CheaperGenericOption | null> {
  const rawGeneric = params.genericName?.trim() || "";
  const rawName = params.medicineName?.trim() || "";

  let lookupIngredient = normalizeIngredientForUsCatalog(rawGeneric);
  const fdaBrandResults =
    !lookupIngredient && rawName
      ? await queryOpenFdaNdc(
          `brand_name:"${rawName.replace(/"/g, "")}" AND finished:true`,
          8
        )
      : [];

  if (!lookupIngredient && fdaBrandResults.length > 0) {
    const singleIng = fdaBrandResults.find(
      (r) => (r.active_ingredients ?? []).length === 1
    );
    lookupIngredient = normalizeIngredientForUsCatalog(
      singleIng?.active_ingredients?.[0]?.name || singleIng?.generic_name || ""
    );
  }

  if (!lookupIngredient || lookupIngredient.length < 3) {
    return null;
  }

  const datasetId = await resolveLatestNadacDatasetId();
  const safeIng = lookupIngredient.split(" ")[0] ?? lookupIngredient;

  const [fdaNdaMatches, fdaMatches, genericNadacRows] = await Promise.all([
    queryOpenFdaNdc(
      `active_ingredients.name:"${lookupIngredient.replace(/"/g, "")}" AND finished:true AND marketing_category:"NDA"`,
      10
    ),
    queryOpenFdaNdc(
      `active_ingredients.name:"${lookupIngredient.replace(/"/g, "")}" AND finished:true`,
      15
    ),
    queryNadacByDescription(datasetId, safeIng, 50),
  ]);

  if (genericNadacRows.length === 0) {
    return null;
  }

  const { brandNames, canonicalGeneric } = extractSingleIngredientBrands(
    [...fdaNdaMatches, ...fdaMatches],
    lookupIngredient
  );

  // Also query NADAC for brand counterparts discovered via openFDA
  const brandQueryTerms = [...brandNames];
  if (rawName && !brandQueryTerms.some((b) => b.toLowerCase() === rawName.toLowerCase())) {
    brandQueryTerms.unshift(rawName);
  }
  const brandNadacBatches = await Promise.all(
    brandQueryTerms
      .slice(0, 3)
      .map((brand) => queryNadacByDescription(datasetId, brand, 25))
  );
  const allNadacRows = [...genericNadacRows, ...brandNadacBatches.flat()];

  const targetStrength = normalizeStrengthToken(params.strength);
  const targetForm = normalizeFormToken(params.dosageForm);

  const matchesTargetSpec = (row: NadacRow): boolean => {
    const desc = row.ndc_description || "";
    if (targetStrength) {
      const rowStr = normalizeStrengthToken(parseStrengthFromDescription(desc));
      if (rowStr !== targetStrength) return false;
    }
    if (targetForm) {
      const rowForm = normalizeFormToken(parseFormFromDescription(desc));
      if (rowForm && rowForm !== targetForm) return false;
    }
    return true;
  };

  // Deduplicate by NDC while keeping only rows matching target strength & form
  const deduped = new Map<string, NadacRow>();
  for (const row of allNadacRows) {
    if (!row.ndc || deduped.has(row.ndc)) continue;
    if (!matchesTargetSpec(row)) continue;
    deduped.set(row.ndc, row);
  }

  const rows = Array.from(deduped.values());
  const genericRows = rows.filter((r) => {
    const p = Number(r.nadac_per_unit);
    return (
      r.classification_for_rate_setting === "G" &&
      Number.isFinite(p) &&
      p > 0 &&
      r.ndc_description.toUpperCase().includes(safeIng.toUpperCase())
    );
  });

  if (genericRows.length === 0) {
    return null;
  }

  // Pick lowest-priced matching generic
  genericRows.sort(
    (a, b) => Number(a.nadac_per_unit) - Number(b.nadac_per_unit)
  );
  const cheapestGeneric = genericRows[0];
  const cheapestGenericPrice = Number(cheapestGeneric.nadac_per_unit);
  const cheapestStrength = normalizeStrengthToken(
    parseStrengthFromDescription(cheapestGeneric.ndc_description)
  );
  const cheapestForm = normalizeFormToken(
    parseFormFromDescription(cheapestGeneric.ndc_description)
  );

  // Find a matching Brand ('B') product with identical strength, form, and pricing unit
  const brandRows = rows.filter((r) => {
    const p = Number(r.nadac_per_unit);
    if (
      r.classification_for_rate_setting !== "B" ||
      !Number.isFinite(p) ||
      p <= cheapestGenericPrice
    ) {
      return false;
    }
    if (r.pricing_unit !== cheapestGeneric.pricing_unit) return false;
    const rowStr = normalizeStrengthToken(
      parseStrengthFromDescription(r.ndc_description)
    );
    const rowForm = normalizeFormToken(
      parseFormFromDescription(r.ndc_description)
    );
    return rowStr === cheapestStrength && rowForm === cheapestForm;
  });

  if (brandRows.length === 0) {
    return null;
  }

  // Prefer brand matching the prescribed name if present; otherwise pick brand reference
  const preferredBrand =
    (rawName
      ? brandRows.find((b) =>
          b.ndc_description.toLowerCase().includes(rawName.toLowerCase())
        )
      : undefined) ?? brandRows[0];

  const brandPrice = Number(preferredBrand.nadac_per_unit);
  const genericLabel =
    parseNamePrefixFromDescription(cheapestGeneric.ndc_description) ||
    canonicalGeneric;

  return {
    medicine_id: `nadac:${cheapestGeneric.ndc}`,
    brand_name: `${genericLabel} (Reference Brand: ${parseNamePrefixFromDescription(
      preferredBrand.ndc_description
    )})`,
    generic_name: rawGeneric
      ? `${rawGeneric} (${canonicalGeneric})`
      : canonicalGeneric,
    strength: parseStrengthFromDescription(cheapestGeneric.ndc_description),
    dosage_form: parseFormFromDescription(cheapestGeneric.ndc_description),
    pack_size: formatPricingUnitLabel(cheapestGeneric.pricing_unit),
    manufacturer: "Verified US Generic (CMS NADAC / FDA)",
    price: cheapestGenericPrice,
    currency: "USD",
    source_name: "CMS NADAC 2026 & openFDA",
    effective_date:
      cheapestGeneric.effective_date ||
      cheapestGeneric.as_of_date ||
      new Date().toISOString().slice(0, 10),
    reference_brand_price: brandPrice,
    reference_currency: "USD",
  };
}

/**
 * Searches official CMS NADAC + openFDA NDC Directory in real time when the user
 * searches in Medicine Information or when the local catalog has no records.
 */
export async function searchLiveOfficialCatalog(params: {
  query: string;
  dosageForm?: string;
}): Promise<MedicineCatalogItem[]> {
  const rawQuery = params.query.trim();
  if (!rawQuery) return [];

  const parsedStrength = parseStrengthFromDescription(rawQuery);
  const requestedStrength =
    parsedStrength !== "Standard" ? normalizeStrengthToken(parsedStrength) : "";

  const coreTerm = extractCoreIngredientFromDescription(rawQuery);
  const normalized = normalizeIngredientForUsCatalog(coreTerm) || coreTerm;
  if (!normalized || normalized.length < 3) return [];

  const datasetId = await resolveLatestNadacDatasetId();
  const safeTerm =
    normalized
      .split(/\s+/)
      .find((w) => w.length >= 3 && !/^\d+$/.test(w)) || normalized;

  const escapedNorm = normalized.replace(/"/g, "");
  const [nadacDirectRows, fdaDirectRows] = await Promise.all([
    queryNadacByDescription(
      datasetId,
      requestedStrength ? `${safeTerm} ${parsedStrength}` : safeTerm,
      25
    ),
    queryOpenFdaNdc(
      `(brand_name:"${escapedNorm}" OR generic_name:"${escapedNorm}" OR active_ingredients.name:"${escapedNorm}") AND finished:true`,
      15
    ),
  ]);

  // Resolve canonical active ingredient from openFDA (e.g. Lyrica -> Pregabalin)
  const resolvedIngRaw =
    fdaDirectRows.find((r) => (r.active_ingredients ?? []).length === 1)
      ?.active_ingredients?.[0]?.name ||
    fdaDirectRows[0]?.active_ingredients?.[0]?.name ||
    fdaDirectRows[0]?.generic_name ||
    normalized;
  const canonicalIngredient =
    extractCoreIngredientFromDescription(resolvedIngRaw) || normalized;
  const searchIngWord =
    canonicalIngredient
      .split(/\s+/)
      .find((w) => w.length >= 4 && !/^\d+$/.test(w)) || canonicalIngredient;

  const escapedCanon = canonicalIngredient.replace(/"/g, "");
  const [nadacGenericRows, fdaNdaRows] = await Promise.all([
    searchIngWord.toLowerCase() !== safeTerm.toLowerCase()
      ? queryNadacByDescription(
          datasetId,
          requestedStrength ? `${searchIngWord} ${parsedStrength}` : searchIngWord,
          25
        )
      : Promise.resolve([]),
    queryOpenFdaNdc(
      `active_ingredients.name:"${escapedCanon}" AND finished:true AND marketing_category:"NDA"`,
      10
    ),
  ]);

  const { brandNames } = extractSingleIngredientBrands(
    [...fdaNdaRows, ...fdaDirectRows],
    canonicalIngredient
  );
  const extraBrandTerms = brandNames.filter(
    (b) => b.toLowerCase() !== safeTerm.toLowerCase()
  );
  const brandNadacRows = (
    await Promise.all(
      extraBrandTerms.slice(0, 2).map((b) =>
        queryNadacByDescription(
          datasetId,
          requestedStrength ? `${b} ${parsedStrength}` : b,
          15
        )
      )
    )
  ).flat();

  const combined: MedicineCatalogItem[] = [];
  const seenKeys = new Set<string>();

  for (const row of [...nadacDirectRows, ...brandNadacRows, ...nadacGenericRows]) {
    const item = nadacRowToCatalogItem(row, canonicalIngredient);
    if (
      requestedStrength &&
      normalizeStrengthToken(item.strength) !== requestedStrength
    ) {
      continue;
    }
    const dedupeKey = `${item.brand_name}|${item.strength}|${item.dosage_form}`.toLowerCase();
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    combined.push(item);
  }

  for (const fda of [...fdaNdaRows, ...fdaDirectRows]) {
    if (!fda.brand_name && !fda.generic_name) continue;
    const item = fdaResultToCatalogItem(fda);
    if (
      requestedStrength &&
      normalizeStrengthToken(item.strength) !== requestedStrength
    ) {
      continue;
    }
    const dedupeKey = `${item.brand_name}|${item.strength}|${item.dosage_form}`.toLowerCase();
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    combined.push(item);
  }

  const formFilter =
    params.dosageForm && params.dosageForm !== "All"
      ? params.dosageForm.toLowerCase()
      : "";

  return combined
    .filter(
      (item) =>
        !formFilter || item.dosage_form.toLowerCase().includes(formFilter)
    )
    .sort((a, b) => {
      const aHasPrice = (a.medicine_prices?.length ?? 0) > 0 ? 1 : 0;
      const bHasPrice = (b.medicine_prices?.length ?? 0) > 0 ? 1 : 0;
      if (aHasPrice !== bHasPrice) return bHasPrice - aHasPrice;
      const ap = a.medicine_prices?.[0]?.price ?? 0;
      const bp = b.medicine_prices?.[0]?.price ?? 0;
      return bp - ap;
    })
    .slice(0, 12);
}

/**
 * Evaluates verified equivalents & NADAC prices for a live `nadac:...` or `fda:...`
 * catalog item selected in the Medicine Information modal.
 */
export async function getLiveMedicineWithAlternatives(liveId: string): Promise<{
  source: MedicineCatalogItem;
  alternatives: MedicineAlternativeMatch[];
} | null> {
  const datasetId = await resolveLatestNadacDatasetId();
  let source: MedicineCatalogItem | null = null;
  let ingredient = "";

  if (liveId.startsWith("nadac:")) {
    const ndc = liveId.slice("nadac:".length);
    const rows = await queryNadacByNdc(datasetId, ndc);
    if (rows[0]) {
      const productNdcs = formatNdcProductCandidates(ndc);
      const coreGuess = extractCoreIngredientFromDescription(
        rows[0].ndc_description
      );
      const ndcQuery = productNdcs
        .map((p) => `product_ndc:"${p}"`)
        .join(" OR ");
      let fda = ndcQuery ? await queryOpenFdaNdc(ndcQuery, 3) : [];
      if (fda.length === 0 && coreGuess) {
        fda = await queryOpenFdaNdc(
          `(brand_name:"${coreGuess.replace(/"/g, "")}" OR generic_name:"${coreGuess.replace(
            /"/g,
            ""
          )}" OR active_ingredients.name:"${coreGuess.replace(/"/g, "")}") AND finished:true`,
          3
        );
      }
      ingredient =
        fda[0]?.active_ingredients?.[0]?.name ||
        fda[0]?.generic_name ||
        coreGuess;
      source = nadacRowToCatalogItem(
        rows[0],
        ingredient,
        fda[0]?.labeler_name
      );
      if (fda[0]?.dosage_form && source.dosage_form === "Dosage unit") {
        source.dosage_form = fda[0].dosage_form;
      }
    }
  } else if (liveId.startsWith("fda:")) {
    const productNdc = liveId.slice("fda:".length);
    const fda = await queryOpenFdaNdc(
      `product_ndc:"${productNdc.replace(/"/g, "")}"`,
      1
    );
    if (fda[0]) {
      source = fdaResultToCatalogItem(fda[0]);
      ingredient =
        fda[0].active_ingredients?.[0]?.name || fda[0].generic_name || "";
    }
  }

  if (!source) return null;

  const cleanedIng = extractCoreIngredientFromDescription(ingredient);
  const normalizedIng =
    normalizeIngredientForUsCatalog(cleanedIng) ||
    cleanedIng ||
    "";
  if (!normalizedIng || normalizedIng.length < 3) {
    return { source, alternatives: [] };
  }

  const searchWord =
    normalizedIng
      .split(/\s+/)
      .find((w) => w.length >= 4 && !/^\d+$/.test(w)) || normalizedIng;

  const strengthSearch =
    source.strength && source.strength !== "Standard"
      ? `${searchWord} ${source.strength}`
      : searchWord;

  const [fdaNdaCands, fdaCands, nadacExactCands, nadacBroadCands] =
    await Promise.all([
      queryOpenFdaNdc(
        `active_ingredients.name:"${searchWord.replace(/"/g, "")}" AND finished:true AND marketing_category:"NDA"`,
        10
      ),
      queryOpenFdaNdc(
        `active_ingredients.name:"${searchWord.replace(/"/g, "")}" AND finished:true`,
        15
      ),
      queryNadacByDescription(datasetId, strengthSearch, 25),
      queryNadacByDescription(datasetId, searchWord, 25),
    ]);

  const { brandNames } = extractSingleIngredientBrands(
    [...fdaNdaCands, ...fdaCands],
    searchWord
  );
  const brandNadac = await Promise.all(
    brandNames.slice(0, 3).map((b) =>
      queryNadacByDescription(
        datasetId,
        source.strength && source.strength !== "Standard"
          ? `${b} ${source.strength}`
          : b,
        10
      )
    )
  );

  const candidateItems: MedicineCatalogItem[] = [];
  const seenCardKeys = new Set<string>();

  for (const row of [...brandNadac.flat(), ...nadacExactCands, ...nadacBroadCands]) {
    const item = nadacRowToCatalogItem(row, searchWord);
    const dedupeKey = `${item.brand_name}|${item.strength}|${item.dosage_form}`.toLowerCase();
    if (item.id === source.id || seenCardKeys.has(dedupeKey)) continue;
    if (
      item.brand_name.toLowerCase() === source.brand_name.toLowerCase() &&
      item.strength.toLowerCase() === source.strength.toLowerCase() &&
      item.dosage_form.toLowerCase() === source.dosage_form.toLowerCase()
    ) {
      continue;
    }
    seenCardKeys.add(dedupeKey);
    candidateItems.push(item);
  }

  for (const fda of [...fdaNdaCands, ...fdaCands]) {
    if (!fda.brand_name && !fda.generic_name) continue;
    const item = fdaResultToCatalogItem(fda);
    const key = `${item.brand_name}|${item.strength}|${item.dosage_form}`.toLowerCase();
    if (item.id === source.id || seenCardKeys.has(key)) {
      continue;
    }
    seenCardKeys.add(key);
    candidateItems.push(item);
  }

  const allAlternatives = compareVerifiedMedicines(source, candidateItems);
  const exactPriced = allAlternatives.filter(
    (a) =>
      a.match_type === "exact_composition_match" &&
      a.latest_verified_price !== null
  );
  const exactAll = allAlternatives.filter(
    (a) => a.match_type === "exact_composition_match"
  );

  const filtered =
    exactPriced.length > 0
      ? exactPriced
      : exactAll.length > 0
      ? exactAll
      : allAlternatives.filter((a) => a.latest_verified_price !== null);

  const finalList = filtered.length > 0 ? filtered : allAlternatives;

  finalList.sort((a, b) => {
    const ap = a.latest_verified_price?.price ?? Number.MAX_SAFE_INTEGER;
    const bp = b.latest_verified_price?.price ?? Number.MAX_SAFE_INTEGER;
    return ap - bp;
  });

  return { source, alternatives: finalList.slice(0, 8) };
}
