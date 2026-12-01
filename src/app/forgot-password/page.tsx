"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase authentication is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      const origin = window.location.origin;
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${origin}/auth/callback?next=/reset-password`,
        }
      );

      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send reset link."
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
          {sent ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <h1 className="mt-4 text-2xl font-bold text-[#F1F5FA]">
                Check Your Email
              </h1>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                If an account exists for{" "}
                <strong className="text-[#F1F5FA]">{email}</strong>, we have
                sent a password reset link.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B]"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A7B5C9] hover:text-[#20BFD5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
              </Link>
              <h1 className="mt-4 text-2xl font-bold text-[#F1F5FA]">
                Forgot Password
              </h1>
              <p className="mt-1 text-sm text-[#A7B5C9]">
                Enter your email address to receive a password reset link.
              </p>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-950/35 p-3 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-sm font-semibold text-[#F1F5FA]"
                  >
                    Email Address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] py-3 text-sm font-bold text-[#080E1B] transition hover:brightness-110 disabled:opacity-60"
                >
                  {submitting ? "Sending..." : "Send Reset Link"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
