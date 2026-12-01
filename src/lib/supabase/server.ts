import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getPublicSupabaseConfig,
  getServerSupabaseSecretKey,
} from "@/lib/env";
import type { Profile } from "@/types/prescription";

export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  const { configured, url, publishableKey } = getPublicSupabaseConfig();
  if (!configured || !url || !publishableKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is ignored
        }
      },
    },
  });
}

export function createAdminSupabaseClient(): SupabaseClient | null {
  const { url } = getPublicSupabaseConfig();
  const secretKey = getServerSupabaseSecretKey();
  if (!url || !secretKey) {
    return null;
  }
  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export type AuthCheckResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      user: User;
      profile: Profile | null;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

export async function requireAuthenticatedUser(): Promise<AuthCheckResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      error:
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required. Please sign in to continue.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    ok: true,
    supabase,
    user,
    profile: (profile as Profile | null) ?? null,
  };
}
