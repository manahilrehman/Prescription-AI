"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useApp } from "@/context/AppContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useApp();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase authentication is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      setDone(true);
      showToast({
        title: "Password updated",
        description: "Your password has been updated securely.",
        variant: "success",
      });
      window.setTimeout(() => router.push("/dashboard"), 1200);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />
      <main className="medical-grid-bg flex flex-1 items-center justify-center px-4 py-12">
        <div className="glass-elevated w-full max-w-md rounded-3xl p-8">
          {done ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <h1 className="mt-4 text-2xl font-bold text-[#F1F5FA]">
                Password Updated
              </h1>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                Redirecting you to your dashboard...
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-[#F1F5FA]">
                Set New Password
              </h1>
              <p className="mt-1 text-sm text-[#A7B5C9]">
                Choose a strong password for your Prescription AI account.
              </p>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-950/35 p-3 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#F1F5FA]">
                    New Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#F1F5FA]">
                    Confirm New Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                    <input
                      type="password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] py-3 text-sm font-bold text-[#080E1B] transition hover:brightness-110 disabled:opacity-60"
                >
                  {submitting ? "Updating..." : "Update Password"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
