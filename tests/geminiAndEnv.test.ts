import { afterEach, describe, expect, it } from "vitest";
import {
  buildModelCandidates,
  classifyGeminiError,
  extractPrescriptionWithGemini,
} from "@/lib/ai/gemini";
import { getGeminiServerConfig } from "@/lib/env";

describe("Environment & Gemini error handling", () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }
  });

  it("defaults GEMINI_MODEL to gemini-3.8-flash and never returns fake results without an API key", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;

    const cfg = getGeminiServerConfig();
    expect(cfg.configured).toBe(false);
    expect(cfg.model).toBe("gemini-3.8-flash");

    const res = await extractPrescriptionWithGemini({
      imageBase64: "AAAA",
      mimeType: "image/jpeg",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("MISSING_API_KEY");
    }
  });

  it("classifies 503 high demand as SERVICE_UNAVAILABLE instead of MODEL_UNAVAILABLE", () => {
    const err = new Error(
      '{"error":{"code":503,"message":"This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.","status":"UNAVAILABLE"}}'
    );
    const classified = classifyGeminiError(err);
    expect(classified.code).toBe("SERVICE_UNAVAILABLE");
  });

  it("classifies 404 model not found as MODEL_UNAVAILABLE", () => {
    const classified = classifyGeminiError(
      new Error('{"error":{"code":404,"message":"models/unknown-model is not found"}}')
    );
    expect(classified.code).toBe("MODEL_UNAVAILABLE");
  });

  it("builds deduplicated fallback model candidates keeping configured model first", () => {
    expect(buildModelCandidates("gemini-3.8-flash")).toEqual([
      "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.6-flash",
      "gemini-3-flash-preview",
    ]);
    expect(buildModelCandidates("gemini-3.5-flash-lite")).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.6-flash",
      "gemini-3-flash-preview",
    ]);
  });
});
