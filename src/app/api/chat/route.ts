import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getGeminiServerConfig, getGroqServerConfig } from "@/lib/env";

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
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

// Free in-memory response cache (repeated single-turn questions answer in ~5ms)
const REPLY_CACHE = new Map<
  string,
  { reply: string; model: string; expiresAt: number }
>();
const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_MAX_ENTRIES = 100;

function getCacheKey(
  messages: Array<{ role: "user" | "assistant"; content: string }>
): string | null {
  if (messages.length !== 1) return null;
  return messages[0].content.toLowerCase().replace(/\s+/g, " ").trim();
}

function storeCache(key: string | null, reply: string, model: string) {
  if (!key) return;
  if (REPLY_CACHE.size >= CACHE_MAX_ENTRIES) {
    const firstKey = REPLY_CACHE.keys().next().value;
    if (firstKey) REPLY_CACHE.delete(firstKey);
  }
  REPLY_CACHE.set(key, {
    reply,
    model,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

const CHAT_SYSTEM_PROMPT = `You are "Prescription AI Bot", a fast, friendly healthcare assistant.

STRICT LANGUAGE MATCHING RULE (ALWAYS FOLLOW):
- If the user writes in Roman Urdu (Urdu written in English letters, e.g. "mujhe qamr mei dard hai", "bukhar hai", "kya loon", "kis kaam aati hai", "btao"), you MUST reply in clean, simple, natural Roman Urdu (NOT English!).
- If the user writes in Urdu script (e.g. "مجھے بخار ہے"), reply in simple Urdu script.
- If the user writes in English (e.g. "I have back pain", "what is Panadol for?"), reply in simple, easy English.

Style & Safety rule:
- Keep replies very short and clear: 2 to 4 short lines or bullets max.
- Explain medicine uses, general OTC/care options for common symptoms, and generic formulas clearly.
- Never invent exact prices or give a definitive diagnosis.
- End with one short safety reminder line in the SAME language (e.g. "Doctor ya pharmacist se confirm zaroor karein." for Roman Urdu, or "Always confirm with a doctor or pharmacist before taking or switching medicine." for English).`;

async function callGroqChat(
  messages: Array<{ role: "user" | "assistant"; content: string }>
): Promise<{ reply: string; model: string } | null> {
  const { configured, apiKey, model } = getGroqServerConfig();
  if (!configured || !apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_500);
  try {
    const res = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: CHAT_SYSTEM_PROMPT },
          ...messages.slice(-6),
        ],
        temperature: 0.25,
        max_tokens: 200,
      }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    return { reply: text, model: `groq:${model}` };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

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

  // 1. Try ultra-fast Groq API first (~200-400ms!) when GROQ_API_KEY is configured
  const groqResult = await callGroqChat(parsed.data.messages);
  if (groqResult) {
    storeCache(cacheKey, groqResult.reply, groqResult.model);
    return NextResponse.json(groqResult, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Model-Used": groqResult.model,
      },
    });
  }

  // 2. Fallback to fast parallel Gemini race
  const { configured, apiKey } = getGeminiServerConfig();
  if (!configured || !apiKey) {
    return NextResponse.json(
      {
        error:
          "AI assistant is not configured right now. Add GROQ_API_KEY or GEMINI_API_KEY in .env.local.",
      },
      { status: 503 }
    );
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

    storeCache(cacheKey, winner.reply, winner.model);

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
