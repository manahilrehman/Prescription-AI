import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { getGeminiServerConfig } from "@/lib/env";
import {
  GeminiPrescriptionExtractionSchema,
  type GeminiPrescriptionExtraction,
} from "@/lib/schemas/prescription";

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "RATE_LIMIT"
  | "SERVICE_UNAVAILABLE"
  | "MODEL_UNAVAILABLE"
  | "AUTH_FAILED"
  | "INVALID_AI_RESPONSE"
  | "API_ERROR";

export type GeminiExtractionResult =
  | {
      ok: true;
      model: string;
      data: GeminiPrescriptionExtraction;
    }
  | {
      ok: false;
      model: string;
      code: GeminiErrorCode;
      message: string;
    };

const FIELD_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    extracted_value: { type: Type.STRING, nullable: true },
    status: {
      type: Type.STRING,
      enum: ["readable", "unclear", "unreadable", "missing"],
    },
    needs_verification: { type: Type.BOOLEAN },
    evidence_or_note: { type: Type.STRING, nullable: true },
  },
  required: ["extracted_value", "status", "needs_verification", "evidence_or_note"],
};

const PRESCRIPTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    doctor_name: FIELD_SCHEMA,
    clinic_name: FIELD_SCHEMA,
    prescription_date: FIELD_SCHEMA,
    medicines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          medicine_name: FIELD_SCHEMA,
          brand_name: FIELD_SCHEMA,
          generic_ingredient: FIELD_SCHEMA,
          strength: FIELD_SCHEMA,
          dosage_form: FIELD_SCHEMA,
          dosage_instructions: FIELD_SCHEMA,
          frequency: FIELD_SCHEMA,
          timing: FIELD_SCHEMA,
        },
        required: [
          "medicine_name",
          "brand_name",
          "generic_ingredient",
          "strength",
          "dosage_form",
          "dosage_instructions",
          "frequency",
          "timing",
        ],
      },
    },
    overall_notes: { type: Type.STRING, nullable: true },
  },
  required: [
    "doctor_name",
    "clinic_name",
    "prescription_date",
    "medicines",
    "overall_notes",
  ],
};

const CLINICAL_EXTRACTION_PROMPT = `You are a clinical prescription digitization assistant.
Inspect the uploaded medical prescription image carefully and extract ONLY what is visibly written on the page.

STRICT ACCURACY & SAFETY RULES:
1. NEVER guess or invent handwritten medicine names, strengths, dosages, frequencies, doctor names, clinic names, or dates.
2. If any field is illegible, cut off, smudged, or absent, set "extracted_value" to null, set "status" to "unreadable" or "missing" (or "unclear" if partially legible), and set "needs_verification" to true.
3. For uncertain or partially legible handwriting, explain why in "evidence_or_note" (e.g., "Handwritten characters obscured; verify directly against original prescription").
4. Only populate "generic_ingredient" when the active generic name is visibly written or unambiguously identifiable from the written name; otherwise set "extracted_value" to null and "status" to "missing".
5. Format readable "prescription_date" as YYYY-MM-DD when complete; if partial or unclear, keep null and note it in "evidence_or_note".
6. Never include fabricated confidence percentages or medical recommendations.
7. Return strictly valid JSON matching the requested schema.`;

export function classifyGeminiError(err: unknown): {
  code: GeminiErrorCode;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("unavailable") ||
    lower.includes("overloaded") ||
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("aborted")
  ) {
    return {
      code: "SERVICE_UNAVAILABLE",
      message:
        "Google Gemini servers are temporarily busy (503). Please wait a few seconds and click Retry AI Scan.",
    };
  }
  if (lower.includes("429") || lower.includes("quota") || lower.includes("rate")) {
    return {
      code: "RATE_LIMIT",
      message:
        "Google Gemini API rate limit or quota reached. Please wait a moment and try again.",
    };
  }
  if (
    lower.includes("not found") ||
    lower.includes("404") ||
    lower.includes("unsupported") ||
    lower.includes("invalid model") ||
    lower.includes("does not exist") ||
    lower.includes("is not supported")
  ) {
    return {
      code: "MODEL_UNAVAILABLE",
      message: `Configured Gemini model is unavailable or unsupported (${raw}). Check GEMINI_MODEL in .env.local.`,
    };
  }
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("api key") ||
    lower.includes("permission")
  ) {
    return {
      code: "AUTH_FAILED",
      message:
        "Google Gemini API authentication failed. Verify GEMINI_API_KEY in .env.local.",
    };
  }
  return {
    code: "API_ERROR",
    message: `Gemini processing failed: ${raw}`,
  };
}

const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3-flash-preview",
] as const;

export function buildModelCandidates(primaryModel: string): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const candidate of [primaryModel.trim(), ...FALLBACK_GEMINI_MODELS]) {
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      ordered.push(candidate);
    }
  }
  return ordered;
}

function shouldTryFallbackModel(code: GeminiErrorCode): boolean {
  return (
    code === "SERVICE_UNAVAILABLE" ||
    code === "MODEL_UNAVAILABLE" ||
    code === "RATE_LIMIT"
  );
}

async function runSingleModelAttempt(params: {
  apiKey: string;
  model: string;
  imageBase64: string;
  mimeType: "image/jpeg" | "image/png";
  timeoutMs: number;
  attempts: number;
}): Promise<GeminiExtractionResult> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), params.timeoutMs + 2_000);

  try {
    const ai = new GoogleGenAI({
      apiKey: params.apiKey,
      httpOptions: {
        timeout: params.timeoutMs,
        retryOptions: {
          attempts: params.attempts,
          initialDelay: 0.7,
          maxDelay: 1.5,
        },
      },
    });

    const response = await ai.models.generateContent({
      model: params.model,
      contents: [
        {
          role: "user",
          parts: [
            { text: CLINICAL_EXTRACTION_PROMPT },
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.imageBase64,
              },
            },
          ],
        },
      ],
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: PRESCRIPTION_RESPONSE_SCHEMA,
        abortSignal: controller.signal,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return {
        ok: false,
        model: params.model,
        code: "INVALID_AI_RESPONSE",
        message: "Gemini returned an empty response for this image.",
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        model: params.model,
        code: "INVALID_AI_RESPONSE",
        message: "Gemini returned non-JSON output that failed validation.",
      };
    }

    const validated = GeminiPrescriptionExtractionSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        model: params.model,
        code: "INVALID_AI_RESPONSE",
        message: `Gemini output did not match the expected clinical schema: ${validated.error.issues
          .map((i) => i.path.join("."))
          .join(", ")}`,
      };
    }

    return {
      ok: true,
      model: params.model,
      data: validated.data,
    };
  } catch (err) {
    const classified = classifyGeminiError(err);
    return {
      ok: false,
      model: params.model,
      code: classified.code,
      message: classified.message,
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export async function extractPrescriptionWithGemini(params: {
  imageBase64: string;
  mimeType: "image/jpeg" | "image/png";
}): Promise<GeminiExtractionResult> {
  const { configured, apiKey, model } = getGeminiServerConfig();

  if (!configured || !apiKey) {
    return {
      ok: false,
      model,
      code: "MISSING_API_KEY",
      message:
        "GEMINI_API_KEY is not configured on the server. Add your Gemini API key to .env.local to process prescriptions.",
    };
  }

  const candidates = buildModelCandidates(model);
  let primaryFailure: GeminiExtractionResult | null = null;
  let lastFailure: GeminiExtractionResult | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const candidateModel = candidates[i];
    const isLast = i === candidates.length - 1;
    const result = await runSingleModelAttempt({
      apiKey,
      model: candidateModel,
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      timeoutMs: isLast ? 16_000 : 12_000,
      attempts: 1,
    });

    if (result.ok) {
      return result;
    }

    if (i === 0) {
      primaryFailure = result;
    }
    lastFailure = result;
    if (!shouldTryFallbackModel(result.code)) {
      return result;
    }
  }

  return (
    primaryFailure ??
    lastFailure ?? {
      ok: false,
      model,
      code: "API_ERROR",
      message: "Gemini processing failed across available models.",
    }
  );
}
