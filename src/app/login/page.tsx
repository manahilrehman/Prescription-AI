"use client";

/**
 * LOGIN PAGE (/login)
 * Handles user sign-in via Supabase Auth and verification email resend.
 */

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useApp } from "@/context/AppContext";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isConfigured, refreshProfile, showToast } = useApp();

  const redirectTo = searchParams.get("redirect") || "/dashboard";
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(callbackError);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const isEmailNotConfirmed = Boolean(
    formError && formError.toLowerCase().includes("email not confirmed")
  );

  const handleResendConfirmation = async () => {
    setResendNotice(null);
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
        setResendNotice(`Could not resend verification email: ${error.message}`);
        return;
      }
      setResendNotice(
        `Verification link re-sent to ${email.trim()}. Check your Inbox and Spam folder.`
      );
      showToast({
        title: "Verification email sent",
        description: `Check Inbox & Spam for ${email.trim()}.`,
        variant: "info",
      });
    } finally {
      setResending(false);
    }
  };

  const validate = () => {
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!password || password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFormError(
        "Supabase authentication is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local."
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setFormError(error?.message || "Invalid email or password.");
        return;
      }

      await refreshProfile();
      showToast({
        title: "Signed in",
        description: `Welcome back, ${data.user.email}.`,
        variant: "success",
      });
      router.push(redirectTo.startsWith("/") ? redirectTo : "/dashboard");
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Authentication request failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="glass-elevated grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12"
    >
      <div className="relative flex flex-col justify-between border-b border-[#24364D] bg-gradient-to-br from-[#0D1628] via-[#121F33] to-[#172840] p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
        <div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#20BFD5]/15 text-[#20BFD5]">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-[#F1F5FA]">
            Welcome Back to Prescription AI
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#A7B5C9]">
            Sign in to access your private prescription archive, upload new
            prescriptions, and verify extracted medicine tables.
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-[#24364D] bg-[#080E1B]/70 p-4 text-xs text-[#A7B5C9]">
          <div className="flex items-center gap-2 font-semibold text-[#20BFD5]">
            <ShieldCheck className="h-4 w-4" />
            Protected Health Workspace
          </div>
          <p className="mt-1.5 leading-relaxed">
            Your prescription images and digital records are scoped strictly to
            your authenticated account.
          </p>
        </div>
      </div>

      <div className="bg-[#121F33] p-8 sm:p-10 lg:col-span-7">
        <h2 className="text-2xl font-bold text-[#F1F5FA]">Sign In</h2>
        <p className="mt-1 text-sm text-[#A7B5C9]">
          Enter your account credentials to continue.
        </p>

        {!isConfigured && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/30 p-3 text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Supabase environment variables are missing. Configure{" "}
              <code>.env.local</code> to enable authentication.
            </span>
          </div>
        )}

        {formError && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-red-500/35 bg-red-950/35 p-3.5 text-xs text-red-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <div>
                <p className="font-semibold">{formError}</p>
                {isEmailNotConfirmed && (
                  <p className="mt-1 text-red-200/85">
                    Your account exists, but your email has not been confirmed
                    yet. Check your Gmail Inbox/Spam for the confirmation link,
                    or click below to resend it.
                  </p>
                )}
              </div>
            </div>
            {isEmailNotConfirmed && (
              <div className="flex flex-wrap items-center gap-2 pl-6">
                <button
                  type="button"
                  disabled={resending || !email.trim()}
                  onClick={() => void handleResendConfirmation()}
                  className="rounded-lg border border-[#20BFD5]/40 bg-[#20BFD5]/15 px-3 py-1.5 text-[11px] font-bold text-[#20BFD5] transition hover:bg-[#20BFD5]/25 disabled:opacity-50"
                >
                  {resending ? "Sending..." : "Resend Verification Email"}
                </button>
              </div>
            )}
            {resendNotice && (
              <p className="pl-6 text-[11px] font-medium text-[#20BFD5]">
                {resendNotice}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-semibold text-[#F1F5FA]"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full rounded-xl border bg-[#0D1628] py-3 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none transition focus:ring-2 ${
                  fieldErrors.email
                    ? "border-red-500/60 focus:ring-red-500/20"
                    : "border-[#24364D] focus:border-[#20BFD5] focus:ring-[#20BFD5]/25"
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-red-400">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#F1F5FA]"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#20BFD5] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-[#A7B5C9]" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full rounded-xl border bg-[#0D1628] py-3 pl-10 pr-11 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none transition focus:ring-2 ${
                  fieldErrors.password
                    ? "border-red-500/60 focus:ring-red-500/20"
                    : "border-[#24364D] focus:border-[#20BFD5] focus:ring-[#20BFD5]/25"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-3 rounded-lg p-1 text-[#A7B5C9] hover:text-[#F1F5FA]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-red-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] py-3.5 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Login to Dashboard"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#A7B5C9]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#20BFD5] hover:underline"
          >
            Create account
          </Link>
        </p>
      </div>
    </motion.div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />
      <main className="medical-grid-bg flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Suspense
          fallback={
            <div className="text-sm text-[#A7B5C9]">Loading sign-in form...</div>
          }
        >
          <LoginFormContent />
        </Suspense>
      </main>
    </div>
  );
}
