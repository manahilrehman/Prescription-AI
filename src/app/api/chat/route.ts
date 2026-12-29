import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getGeminiServerConfig } from "@/lib/env";

const ChatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000),
      })
    )
    .min(1)
    .max(20),
});

const RACE_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"] as const;

// Free in-memory response cache (repeated single/latest questions answer in ~5ms)
const REPLY_CACHE = new Map<string, { reply: string; model: string; expiresAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX_ENTRIES = 100;

function getCacheKey(messages: Array<{ role: "user" | "assistant"; content: string }>): string | null {
  if (messages.length !== 1) return null;
  return messages[0].content.toLowerCase().replace(/\s+/g, " ").trim();
}

const CHAT_SYSTEM_PROMPT = `You are "Prescription AI Bot", a fast, friendly healthcare assistant.

STRICT LANGUAGE RULE:
- ALWAYS reply in simple, easy-to-understand ENGLISH by default — even if the user writes casually or mixes words.
- ONLY reply in Roman Urdu or Urdu if the user explicitly asks you to (e.g. "in Roman Urdu", "in Urdu", "Urdu mein batao", "Roman mein batao").

Style & Safety rule:
- Keep replies very short and clear: 2 to 4 short lines or bullets max.
- Explain medicine uses, general OTC/care options for common symptoms, and generic formulas clearly ("Instead of the expensive brand, the generic formula is X — ask your pharmacist for a lower-cost brand with the same formula").
- Never invent exact prices or give a definitive diagnosis.
- End with one short reminder line: confirm with a doctor or pharmacist before taking or switching medicine.`;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid message." },
      { status: 400 }
    );
  }

  const { configured, apiKey } = getGeminiServerConfig();
  if (!configured || !apiKey) {
    return NextResponse.json(
      {
        error:
          "AI assistant is not configured right now. Add GEMINI_API_KEY in .env.local.",
      },
      { status: 503 }
    );
  }

  const cacheKey = getCacheKey(parsed.data.messages);
  if (cacheKey) {
    const cached = REPLY_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(
        { reply: cached.reply, model: `${cached.model}:cache` },
        { status: 200, headers: { "Cache-Control": "no-store", "X-Cache": "HIT" } }
      );
    }
  }

  const contents = parsed.data.messages.slice(-4).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const controllers = RACE_MODELS.map(() => new AbortController());
  const hardTimer = setTimeout(() => {
    for (const c of controllers) c.abort();
  }, 6_500);

  try {
    const winner = await Promise.any(
      RACE_MODELS.map(async (modelName, idx) => {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            timeout: 12_000,
            retryOptions: { attempts: 0 },
          },
        });

        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction: CHAT_SYSTEM_PROMPT,
            temperature: 0.25,
            maxOutputTokens: 180,
            abortSignal: controllers[idx].signal,
          },
        });

        const text = response.text?.trim();
        if (!text) {
          throw new Error(`Empty response from ${modelName}`);
        }

        controllers.forEach((c, otherIdx) => {
          if (otherIdx !== idx) c.abort();
        });

        return { reply: text, model: modelName };
      })
    );

    if (cacheKey) {
      if (REPLY_CACHE.size >= CACHE_MAX_ENTRIES) {
        const firstKey = REPLY_CACHE.keys().next().value;
        if (firstKey) REPLY_CACHE.delete(firstKey);
      }
      REPLY_CACHE.set(cacheKey, {
        reply: winner.reply,
        model: winner.model,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
    }

    return NextResponse.json(winner, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Model-Used": winner.model,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Server is busy right now. Please click send to try again." },
      { status: 503 }
    );
  } finally {
    clearTimeout(hardTimer);
  }
}
