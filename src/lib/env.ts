export interface PublicSupabaseConfig {
  configured: boolean;
  url: string | null;
  publishableKey: string | null;
}

export function getPublicSupabaseConfig(): PublicSupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || null;

  return {
    configured: Boolean(url && publishableKey),
    url,
    publishableKey,
  };
}

export function getServerSupabaseSecretKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SECRET_KEY must never be accessed in browser code.");
  }
  return process.env.SUPABASE_SECRET_KEY?.trim() || null;
}

export function getGeminiServerConfig(): {
  configured: boolean;
  apiKey: string | null;
  model: string;
} {
  if (typeof window !== "undefined") {
    throw new Error("GEMINI_API_KEY must never be accessed in browser code.");
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  return {
    configured: Boolean(apiKey),
    apiKey,
    model,
  };
}

export function getGroqServerConfig(): {
  configured: boolean;
  apiKey: string | null;
  model: string;
} {
  if (typeof window !== "undefined") {
    throw new Error("GROQ_API_KEY must never be accessed in browser code.");
  }
  const apiKey = process.env.GROQ_API_KEY?.trim() || null;
  const model = process.env.GROQ_MODEL?.trim() || "llama-3.1-8b-instant";
  return {
    configured: Boolean(apiKey),
    apiKey,
    model,
  };
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}
