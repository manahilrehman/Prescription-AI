import { NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import { getGeminiServerConfig, getGroqServerConfig } from "@/lib/env";
import {
  normalizeIngredientForUsCatalog,
  searchLiveOfficialCatalog,
  getLiveMedicineWithAlternatives,
} from "@/lib/medicines/externalApis";

const SimpleLookupQuerySchema = z.object({
  q: z.string().trim().min(2).max(120),
});

interface GeminiMedicineSimpleInfo {
  known: boolean;
  medicineName: string;
  genericFormula: string;
  usedFor: string;
  simpleAdvice: string;
  commonBrandsSameFormula: string[];
  cheaperOptionNote: string;
}

const SIMPLE_INFO_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    known: { type: Type.BOOLEAN },
    medicineName: { type: Type.STRING },
    genericFormula: { type: Type.STRING },
    usedFor: { type: Type.STRING },
    simpleAdvice: { type: Type.STRING },
    commonBrandsSameFormula: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    cheaperOptionNote: { type: Type.STRING },
  },
  required: [
    "known",
    "medicineName",
    "genericFormula",
    "usedFor",
    "simpleAdvice",
    "commonBrandsSameFormula",
    "cheaperOptionNote",
  ],
};

// Established pharmacology facts for common medicines so popular lookups are instant & reliable
const KNOWN_COMMON_MEDICINES: Record<
  string,
  Omit<GeminiMedicineSimpleInfo, "known">
> = {
  augmentin: {
    medicineName: "Augmentin",
    genericFormula: "Amoxicillin + Clavulanic Acid",
    usedFor:
      "Treats bacterial infections (such as throat, ear, sinus, chest, or skin infections). Antibiotic — only take when prescribed by a doctor.",
    simpleAdvice:
      "Confirm the dose and course with your doctor or pharmacist before switching brands.",
    commonBrandsSameFormula: ["Co-Amoxiclav", "Amoxiclav", "Curam", "Klamoks"],
    cheaperOptionNote:
      "Ask your pharmacist for a lower-cost generic containing Amoxicillin + Clavulanic Acid.",
  },
  panadol: {
    medicineName: "Panadol",
    genericFormula: "Paracetamol (Acetaminophen)",
    usedFor:
      "Relieves fever, headache, toothache, and mild-to-moderate body pain.",
    simpleAdvice:
      "Check the label for safe dosing and confirm with your doctor or pharmacist if fever continues.",
    commonBrandsSameFormula: ["Calpol", "Febrol", "Disprol", "Paracetamol Generic"],
    cheaperOptionNote:
      "Ask your pharmacist for plain Paracetamol tablets for the same effect at a lower price.",
  },
  lyrica: {
    medicineName: "Lyrica",
    genericFormula: "Pregabalin",
    usedFor:
      "Used for nerve pain, fibromyalgia, and certain types of seizures.",
    simpleAdvice:
      "Never stop or switch Pregabalin brands without confirming with your doctor or pharmacist.",
    commonBrandsSameFormula: ["Pregabalin Generic", "Maxgalin", "Pregab", "Zeegap"],
    cheaperOptionNote:
      "Ask your pharmacist for a lower-cost Pregabalin brand in your prescribed strength.",
  },
  risek: {
    medicineName: "Risek",
    genericFormula: "Omeprazole",
    usedFor:
      "Reduces stomach acid to help with acidity, heartburn, acid reflux, and ulcers.",
    simpleAdvice:
      "Confirm with your doctor or pharmacist before switching or taking long-term.",
    commonBrandsSameFormula: ["Omeprazole Generic", "Omez", "Losec", "Omega"],
    cheaperOptionNote:
      "Ask your pharmacist for a lower-cost Omeprazole capsule with the same formula.",
  },
  brufen: {
    medicineName: "Brufen",
    genericFormula: "Ibuprofen",
    usedFor:
      "Reduces pain, swelling, inflammation, and fever (headache, muscle pain, period cramps).",
    simpleAdvice:
      "Take with food if needed and confirm with your doctor or pharmacist before use.",
    commonBrandsSameFormula: ["Ibuprofen Generic", "Advil", "Nurofen"],
    cheaperOptionNote:
      "Ask your pharmacist for plain Ibuprofen with the exact same formula.",
  },
  glucophage: {
    medicineName: "Glucophage",
    genericFormula: "Metformin",
    usedFor: "Helps control high blood sugar levels in type 2 diabetes.",
    simpleAdvice:
      "Always confirm with your doctor before changing your diabetes medicine brand.",
    commonBrandsSameFormula: ["Metformin Generic", "Neodipar", "Glyciphage"],
    cheaperOptionNote:
      "Ask your pharmacist for a lower-cost Metformin tablet in your prescribed strength.",
  },
  flagyl: {
    medicineName: "Flagyl",
    genericFormula: "Metronidazole",
    usedFor:
      "Treats certain bacterial and parasitic stomach, dental, and skin infections.",
    simpleAdvice:
      "Only take antibiotics when prescribed and confirm with your doctor or pharmacist.",
    commonBrandsSameFormula: ["Metronidazole Generic", "Metrozine", "Entamizole (combo)"],
    cheaperOptionNote:
      "Ask your pharmacist for a lower-cost Metronidazole option with the same formula.",
  },
  ciproxin: {
    medicineName: "Ciproxin",
    genericFormula: "Ciprofloxacin",
    usedFor: "An antibiotic used to treat certain bacterial infections.",
    simpleAdvice:
      "Only use antibiotics when prescribed by a doctor and confirm before switching.",
    commonBrandsSameFormula: ["Ciprofloxacin Generic", "Cipro", "Cifran"],
    cheaperOptionNote:
      "Ask your pharmacist for a lower-cost Ciprofloxacin brand in your prescribed strength.",
  },
};

const RACE_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"] as const;

function formatPriceSimple(price: number, currency: string): string {
  const formatted = price < 1 ? price.toFixed(3) : price.toFixed(2);
  return `${currency} ${formatted}`;
}

async function resolveSimpleInfoWithGroq(
  prompt: string
): Promise<GeminiMedicineSimpleInfo | null> {
  const { configured, apiKey, model } = getGroqServerConfig();
  if (!configured || !apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_500);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        temperature: 0.1,
        max_tokens: 260,
        messages: [
          {
            role: "system",
            content:
              'Return strictly valid JSON with keys: "known" (boolean), "medicineName" (string), "genericFormula" (string), "usedFor" (string), "simpleAdvice" (string), "commonBrandsSameFormula" (string[]), "cheaperOptionNote" (string).',
          },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = json.choices?.[0]?.message?.content?.trim();
    if (!raw) return null;
    return JSON.parse(raw) as GeminiMedicineSimpleInfo;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveSimpleInfoWithGemini(
  query: string
): Promise<GeminiMedicineSimpleInfo | null> {
  const prompt = `A regular user searched: "${query}".
If this is NOT a real/recognizable medicine name, set "known": false and leave other strings empty (never guess or make up a medicine).
If it IS a real medicine name, set "known": true and explain it in plain, easy ENGLISH:
1. "medicineName": clean brand or medicine name (no trailing hyphens/numbers like "125-").
2. "genericFormula": the real active ingredient name ONLY (e.g., "Amoxicillin + Clavulanic Acid", "Paracetamol", "Pregabalin", "Omeprazole"). NEVER copy the brand name into genericFormula unless the medicine itself is sold only by its generic name.
3. "usedFor": 1 simple sentence explaining what it treats.
4. "simpleAdvice": 1 short safety tip (confirm with doctor or pharmacist before switching).
5. "commonBrandsSameFormula": up to 4 real alternative/generic names with the exact same active ingredient (no invented prices).
6. "cheaperOptionNote": 1 short simple sentence advising to ask a pharmacist for a lower-cost brand with the same formula.`;

  // Try ultra-fast Groq first when configured
  const groqInfo = await resolveSimpleInfoWithGroq(prompt);
  if (groqInfo) return groqInfo;

  const { configured, apiKey } = getGeminiServerConfig();
  if (!configured || !apiKey) return null;

  const controllers = RACE_MODELS.map(() => new AbortController());
  const timer = setTimeout(() => {
    for (const c of controllers) c.abort();
  }, 6_500);

  try {
    const winner = await Promise.any(
      RACE_MODELS.map(async (modelName, idx) => {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { timeout: 12_000, retryOptions: { attempts: 0 } },
        });
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: {
            temperature: 0.15,
            responseMimeType: "application/json",
            responseSchema: SIMPLE_INFO_SCHEMA,
            abortSignal: controllers[idx].signal,
          },
        });
        const raw = response.text?.trim();
        if (!raw) throw new Error("Empty response");
        const parsed = JSON.parse(raw) as GeminiMedicineSimpleInfo;
        controllers.forEach((c, other) => {
          if (other !== idx) c.abort();
        });
        return parsed;
      })
    );
    return winner;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = SimpleLookupQuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a medicine name (at least 2 letters)." },
      { status: 400 }
    );
  }

  const rawQuery = parsed.data.q;
  const normalizedKey = rawQuery
    .toLowerCase()
    .replace(/\b\d+\s*(mg|mcg|g|ml)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const knownLocal = KNOWN_COMMON_MEDICINES[normalizedKey];
  const info: GeminiMedicineSimpleInfo | null = knownLocal
    ? { known: true, ...knownLocal }
    : await resolveSimpleInfoWithGemini(rawQuery);

  // Honest rule: if we genuinely don't recognize the medicine, NEVER dump raw ugly catalog strings!
  if (!info || !info.known || !info.genericFormula.trim()) {
    return NextResponse.json({
      found: false,
      query: rawQuery,
      message:
        "I don't have any idea about this medicine. Please consult your doctor or pharmacist.",
    });
  }

  // Optional live official price comparison (US CMS NADAC & openFDA)
  const lookupTerm =
    normalizeIngredientForUsCatalog(
      info.genericFormula.split(/[\(\/\+]/)[0]
    ) || rawQuery;

  let verifiedBrand: {
    name: string;
    priceLabel: string | null;
    unitLabel: string | null;
    source: string;
    strength: string;
    form: string;
  } | null = null;
  let verifiedCheaper: {
    name: string;
    priceLabel: string;
    brandPriceLabel: string;
    unitLabel: string;
    percentLower: number | null;
    source: string;
    strength: string;
    form: string;
    effectiveDate: string;
  } | null = null;

  try {
    const liveItems = await searchLiveOfficialCatalog({ query: lookupTerm });
    const pricedItems = liveItems.filter(
      (item) => (item.medicine_prices?.length ?? 0) > 0
    );
    const refItem = pricedItems[0] ?? null;

    if (refItem) {
      const refPrice = refItem.medicine_prices?.[0] ?? null;
      const cleanRefName = refItem.brand_name
        .replace(/-\s*$/, "")
        .replace(/\s*\(Generic\)\s*/i, "")
        .trim();
      verifiedBrand = {
        name: cleanRefName,
        priceLabel: refPrice
          ? formatPriceSimple(Number(refPrice.price), refPrice.currency)
          : null,
        unitLabel: refPrice?.pack_size ?? null,
        source: refItem.source_name,
        strength: refItem.strength,
        form: refItem.dosage_form,
      };

      if (
        refPrice &&
        (refItem.id.startsWith("nadac:") || refItem.id.startsWith("fda:"))
      ) {
        const altData = await getLiveMedicineWithAlternatives(refItem.id);
        const cheaperMatch = altData?.alternatives.find(
          (a) =>
            a.match_type === "exact_composition_match" &&
            a.latest_verified_price !== null &&
            Number(a.latest_verified_price.price) < Number(refPrice.price)
        );
        if (cheaperMatch && cheaperMatch.latest_verified_price) {
          const cp = Number(cheaperMatch.latest_verified_price.price);
          const bp = Number(refPrice.price);
          const pct = bp > 0 ? Math.round(((bp - cp) / bp) * 100) : null;
          verifiedCheaper = {
            name: cheaperMatch.candidate.brand_name
              .replace(/-\s*$/, "")
              .replace(/\s*\(Generic\)\s*/i, "")
              .trim(),
            priceLabel: formatPriceSimple(
              cp,
              cheaperMatch.latest_verified_price.currency
            ),
            brandPriceLabel: formatPriceSimple(bp, refPrice.currency),
            unitLabel: cheaperMatch.latest_verified_price.pack_size,
            percentLower: pct && pct > 0 ? pct : null,
            source: cheaperMatch.latest_verified_price.source_name,
            strength: cheaperMatch.candidate.strength,
            form: cheaperMatch.candidate.dosage_form,
            effectiveDate: cheaperMatch.latest_verified_price.effective_date,
          };
        }
      }
    }
  } catch {
    // Live pricing is optional; we still return the clean medicine & generic formula
  }

  return NextResponse.json({
    found: true,
    query: rawQuery,
    medicineName: info.medicineName.trim(),
    genericFormula: info.genericFormula.trim(),
    usedFor: info.usedFor.trim(),
    simpleAdvice: info.simpleAdvice.trim(),
    cheaperOptionNote: info.cheaperOptionNote.trim(),
    sameFormulaNames: (info.commonBrandsSameFormula ?? []).filter(Boolean),
    verifiedComparison:
      verifiedBrand || verifiedCheaper
        ? {
            reference: verifiedBrand,
            cheaper: verifiedCheaper,
          }
        : null,
  });
}
