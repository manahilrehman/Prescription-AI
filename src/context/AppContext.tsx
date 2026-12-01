"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import type { Profile, ToastMessage, UserSettings } from "@/types/prescription";

interface AppContextValue {
  isConfigured: boolean;
  isLoadingAuth: boolean;
  isAuthenticated: boolean;
  authUser: User | null;
  profile: Profile | null;
  settings: UserSettings;
  toasts: ToastMessage[];
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  showToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_SETTINGS: UserSettings = {
  notification_preferences: {
    safety_alerts: true,
    email_summaries: false,
  },
  privacy_preferences: {
    mask_patient_names: false,
    reduced_motion_3d: false,
  },
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function getUserInitials(nameOrEmail: string | null | undefined): string {
  const clean = (nameOrEmail ?? "").trim();
  if (!clean) return "U";
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createBrowserSupabaseClient());
  const isConfigured = Boolean(supabase);

  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const refreshProfile = useCallback(async () => {
    if (!supabase) {
      setProfile(null);
      setSettings(DEFAULT_SETTINGS);
      return;
    }

    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      if (!res.ok) {
        if (res.status === 401) {
          setProfile(null);
          setSettings(DEFAULT_SETTINGS);
        }
        return;
      }
      const json = await res.json();
      if (json.profile) setProfile(json.profile as Profile);
      if (json.settings) setSettings(json.settings as UserSettings);
    } catch {
      // Network error handled by page-level fetchers
    }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      const timer = window.setTimeout(() => {
        setIsLoadingAuth(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let mounted = true;

    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!mounted) return;
        setAuthUser(data.user ?? null);
        if (data.user) {
          await refreshProfile();
        } else {
          setProfile(null);
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingAuth(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      if (nextUser) {
        void refreshProfile();
      } else {
        setProfile(null);
        setSettings(DEFAULT_SETTINGS);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, refreshProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      showToast({
        title: "Sign out failed",
        description: error.message,
        variant: "error",
      });
      return;
    }
    setAuthUser(null);
    setProfile(null);
    setSettings(DEFAULT_SETTINGS);
    showToast({
      title: "Signed out",
      description: "Your session has been ended securely.",
      variant: "info",
    });
  }, [supabase, showToast]);

  return (
    <AppContext.Provider
      value={{
        isConfigured,
        isLoadingAuth,
        isAuthenticated: Boolean(authUser),
        authUser,
        profile,
        settings,
        toasts,
        refreshProfile,
        signOut,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
