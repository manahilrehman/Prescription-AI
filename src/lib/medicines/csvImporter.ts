export interface ValidatedMedicineCsvRow {
  rowNumber: number;
  catalog: {
    brand_name: string;
    generic_name: string;
    active_ingredients: string;
    strength: string;
    dosage_form: string;
    release_formulation: string | null;
    route_of_administration: string | null;
    manufacturer: string;
    registration_number: string;
    pack_size: string;
    source_name: string;
    source_reference: string;
    source_url: string | null;
    verification_status: "verified" | "provisional" | "unverified";
  };
  price?: {
    price: number;
    currency: string;
    pack_size: string;
    source_name: string;
    source_url: string | null;
    effective_date: string;
  };
}

export interface RejectedCsvRow {
  rowNumber: number;
  reason: string;
  raw: Record<string, string>;
}

export interface ParsedCsvImportResult {
  validRows: ValidatedMedicineCsvRow[];
  rejectedRows: RejectedCsvRow[];
  totalRows: number;
  headerError?: string;
}

const REQUIRED_COLUMNS = [
  "brand_name",
  "generic_name",
  "active_ingredients",
  "strength",
  "dosage_form",
  "manufacturer",
  "registration_number",
  "pack_size",
  "source_reference",
] as const;

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export function validateAndParseMedicineCsv(params: {
  csvText: string;
  sourceName: string;
  sourceUrl?: string | null;
  existingRegistrationNumbers?: Set<string>;
  updateExisting?: boolean;
}): ParsedCsvImportResult {
  const lines = params.csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      validRows: [],
      rejectedRows: [],
      totalRows: 0,
      headerError: "CSV must include a header row and at least one data row.",
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const missingCols = REQUIRED_COLUMNS.filter((col) => !headers.includes(col));

  if (missingCols.length > 0) {
    return {
      validRows: [],
      rejectedRows: [],
      totalRows: lines.length - 1,
      headerError: `Missing required CSV columns: ${missingCols.join(", ")}`,
    };
  }

  const seenRegNumbers = new Set<string>();
  const validRows: ValidatedMedicineCsvRow[] = [];
  const rejectedRows: RejectedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rowNumber = i + 1;
    const cells = parseCsvLine(lines[i]);
    const raw: Record<string, string> = {};
    headers.forEach((h, idx) => {
      raw[h] = (cells[idx] ?? "").trim();
    });

    if (cells.length !== headers.length) {
      rejectedRows.push({
        rowNumber,
        reason: `Column count mismatch (expected ${headers.length}, got ${cells.length}).`,
        raw,
      });
      continue;
    }

    const missingFields = REQUIRED_COLUMNS.filter((c) => !raw[c]);
    if (missingFields.length > 0) {
      rejectedRows.push({
        rowNumber,
        reason: `Missing required value(s): ${missingFields.join(", ")}. Never invent missing values.`,
        raw,
      });
      continue;
    }

    const regNo = raw.registration_number.toUpperCase();
    if (seenRegNumbers.has(regNo)) {
      rejectedRows.push({
        rowNumber,
        reason: `Duplicate registration_number "${raw.registration_number}" within uploaded CSV.`,
        raw,
      });
      continue;
    }
    seenRegNumbers.add(regNo);

    if (
      !params.updateExisting &&
      params.existingRegistrationNumbers?.has(regNo)
    ) {
      rejectedRows.push({
        rowNumber,
        reason: `Registration number "${raw.registration_number}" already exists and update_existing is disabled.`,
        raw,
      });
      continue;
    }

    const rawVerStatus = (raw.verification_status || "verified").toLowerCase();
    const verificationStatus: "verified" | "provisional" | "unverified" =
      rawVerStatus === "provisional" || rawVerStatus === "unverified"
        ? rawVerStatus
        : rawVerStatus === "verified"
        ? "verified"
        : "unverified";

    let parsedPrice: ValidatedMedicineCsvRow["price"] | undefined;
    if (raw.price) {
      const numericPrice = Number(raw.price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        rejectedRows.push({
          rowNumber,
          reason: `Invalid numeric price "${raw.price}".`,
          raw,
        });
        continue;
      }
      const effectiveDate = raw.effective_date;
      if (!effectiveDate || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) {
        rejectedRows.push({
          rowNumber,
          reason:
            "Price rows require a valid YYYY-MM-DD effective_date.",
          raw,
        });
        continue;
      }
      parsedPrice = {
        price: numericPrice,
        currency: (raw.currency || "PKR").toUpperCase(),
        pack_size: raw.pack_size,
        source_name: raw.price_source_name || params.sourceName,
        source_url: raw.price_source_url || params.sourceUrl || null,
        effective_date: effectiveDate,
      };
    }

    validRows.push({
      rowNumber,
      catalog: {
        brand_name: raw.brand_name,
        generic_name: raw.generic_name,
        active_ingredients: raw.active_ingredients,
        strength: raw.strength,
        dosage_form: raw.dosage_form,
        release_formulation: raw.release_formulation || null,
        route_of_administration: raw.route_of_administration || null,
        manufacturer: raw.manufacturer,
        registration_number: regNo,
        pack_size: raw.pack_size,
        source_name: raw.source_name || params.sourceName,
        source_reference: raw.source_reference,
        source_url: raw.source_url || params.sourceUrl || null,
        verification_status: verificationStatus,
      },
      price: parsedPrice,
    });
  }

  return {
    validRows,
    rejectedRows,
    totalRows: lines.length - 1,
  };
}
