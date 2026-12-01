import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "@/lib/env";

let browserClient: SupabaseClient | null = null;

export function createBrowserSupabaseClient(): SupabaseClient | null {
  if (browserClient) return browserClient;
  const { configured, url, publishableKey } = getPublicSupabaseConfig();
  if (!configured || !url || !publishableKey) {
    return null;
  }
  browserClient = createBrowserClient(url, publishableKey);
  return browserClient;
}
