"use client";

/**
 * REGISTRATION PAGE (/register)
 * Handles new account signup via Supabase Auth.
 */

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useApp } from "@/context/AppContext";

export default function RegisterPage() {
  const router = useRouter();
  const { isConfigured, refreshProfile, showToast } = useApp();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !email.trim()) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) {
        showToast({
          title: "Resend failed",
          description: error.message,
          variant: "error",
        });
        return;
      }
      showToast({
        title: "Verification email re-sent",
        description: `Check Inbox & Spam for ${email.trim()}.`,
        variant: "info",
      });
    } finally {
      setResending(false);
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (password.length < 8) {
      next.password = "Password must be at least 8 characters.";
    }
    if (confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFormError(
        "Supabase authentication is not configured. Configure .env.local first."
      );
      return;
    }

    setSubmitting(true);
    try {
      const origin = window.location.origin;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      if (data.session) {
        await refreshProfile();
        showToast({
          title: "Account created",
          description: "Your Prescription AI account is ready.",
          variant: "success",
        });
        router.push("/dashboard");
        router.refresh();
      } else {
        setVerificationSent(true);
        showToast({
          title: "Verification email sent",
          description: "Check your inbox to verify your email address.",
          variant: "info",
        });
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />
      <main className="medical-grid-bg flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="glass-elevated grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12"
        >
          <div className="flex flex-col justify-between border-b border-[#24364D] bg-gradient-to-br from-[#0D1628] via-[#121F33] to-[#172840] p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#20BFD5]/15 text-[#20BFD5]">
                <Activity className="h-6 w-6" />
              </div>
              <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#F1F5FA]">
                Create Your Digital Health Account
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#A7B5C9]">
                Upload prescriptions securely, verify AI-extracted medicine
                tables, and maintain a private prescription history.
              </p>
            </div>
            <div className="mt-8 rounded-2xl border border-[#24364D] bg-[#080E1B]/70 p-4 text-xs text-[#A7B5C9]">
              <div className="flex items-center gap-2 font-semibold text-[#20BFD5]">
                <ShieldCheck className="h-4 w-4" />
                Private &amp; Row-Level Secured
              </div>
              <p className="mt-1.5 leading-relaxed">
                Passwords are managed securely through Supabase Auth and never
                stored in plaintext tables.
              </p>
            </div>
          </div>

          <div className="bg-[#121F33] p-8 sm:p-10 lg:col-span-7">
            {verificationSent ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                <h2 className="mt-4 text-2xl font-bold text-[#F1F5FA]">
                  Verify Your Email
                </h2>
                <p className="mt-2 text-sm text-[#A7B5C9]">
                  We sent a verification link to{" "}
                  <strong className="text-[#F1F5FA]">{email}</strong>. Click the
                  link in your Inbox (or Spam folder) to activate your account
                  before signing in.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResend()}
                    className="rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2.5 text-sm font-semibold text-[#20BFD5] hover:border-[#20BFD5] disabled:opacity-50"
                  >
                    {resending ? "Resending..." : "Resend Email"}
                  </button>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B]"
                  >
                    Return to Login
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-[#F1F5FA]">
                  Create Account
                </h2>
                <p className="mt-1 text-sm text-[#A7B5C9]">
                  Register to get started with Prescription AI.
                </p>

                {!isConfigured && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/30 p-3 text-xs text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      Supabase environment variables are missing. Configure{" "}
                      <code>.env.local</code> first.
                    </span>
                  </div>
                )}

                {formError && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-950/35 p-3 text-xs text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{formError}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-sm font-semibold text-[#F1F5FA]"
                    >
                      Full Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                      <input
                        id="reg-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className={`w-full rounded-xl border bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none transition focus:ring-2 ${
                          errors.fullName
                            ? "border-red-500/60 focus:ring-red-500/20"
                            : "border-[#24364D] focus:border-[#20BFD5] focus:ring-[#20BFD5]/25"
                        }`}
                      />
                    </div>
                    {errors.fullName && (
                      <p className="mt-1 text-xs font-medium text-red-400">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-sm font-semibold text-[#F1F5FA]"
                    >
                      Email Address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={`w-full rounded-xl border bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none transition focus:ring-2 ${
                          errors.email
                            ? "border-red-500/60 focus:ring-red-500/20"
                            : "border-[#24364D] focus:border-[#20BFD5] focus:ring-[#20BFD5]/25"
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1 text-xs font-medium text-red-400">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block text-sm font-semibold text-[#F1F5FA]"
                      >
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                        <input
                          id="reg-password"
                          type="password"
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 8 characters"
                          className={`w-full rounded-xl border bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none transition focus:ring-2 ${
                            errors.password
                              ? "border-red-500/60 focus:ring-red-500/20"
                              : "border-[#24364D] focus:border-[#20BFD5] focus:ring-[#20BFD5]/25"
                          }`}
                        />
                      </div>
                      {errors.password && (
                        <p className="mt-1 text-xs font-medium text-red-400">
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-confirm"
                        className="block text-sm font-semibold text-[#F1F5FA]"
                      >
                        Confirm Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
                        <input
                          id="reg-confirm"
                          type="password"
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className={`w-full rounded-xl border bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none transition focus:ring-2 ${
                            errors.confirmPassword
                              ? "border-red-500/60 focus:ring-red-500/20"
                              : "border-[#24364D] focus:border-[#20BFD5] focus:ring-[#20BFD5]/25"
                          }`}
                        />
                      </div>
                      {errors.confirmPassword && (
                        <p className="mt-1 text-xs font-medium text-red-400">
                          {errors.confirmPassword}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] py-3.5 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60"
                  >
                    {submitting ? "Creating Account..." : "Create Account"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-[#A7B5C9]">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[#20BFD5] hover:underline"
                  >
                    Login here
                  </Link>
                </p>
              </>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
