"use client";

/**
 * MAIN USER DASHBOARD (/dashboard)
 * Displays live prescription statistics, recent prescriptions, activity log, and quick actions.
 */

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Pill,
  Plus,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SafetyBanner } from "@/components/ui/SafetyBanner";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { useApp } from "@/context/AppContext";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import type { ActivityLog, Prescription } from "@/types/prescription";

const DashboardMini3D = dynamic(
  () =>
    import("@/components/3d/DashboardMini3D").then((m) => m.DashboardMini3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-44 w-full animate-pulse rounded-2xl bg-[#121F33]" />
    ),
  }
);

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DashboardOverviewPage() {
  const { isAuthenticated, isLoadingAuth, authUser, profile } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalPrescriptions, setTotalPrescriptions] = useState(0);
  const [verifiedPrescriptions, setVerifiedPrescriptions] = useState(0);
  const [needsReviewPrescriptions, setNeedsReviewPrescriptions] = useState(0);
  const [recentPrescriptions, setRecentPrescriptions] = useState<Prescription[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  const loadDashboard = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [statsRes, actRes] = await Promise.all([
        fetch("/api/dashboard/stats", { cache: "no-store" }),
        fetch("/api/activity?limit=6", { cache: "no-store" }),
      ]);

      const statsJson = await statsRes.json();
      const actJson = await actRes.json();

      if (!statsRes.ok) {
        setError(statsJson.error || "Failed to load dashboard statistics.");
        return;
      }
      if (!actRes.ok) {
        setError(actJson.error || "Failed to load recent activity.");
        return;
      }

      setTotalPrescriptions(statsJson.stats.totalPrescriptions);
      setVerifiedPrescriptions(statsJson.stats.verifiedPrescriptions);
      setNeedsReviewPrescriptions(statsJson.stats.needsReviewPrescriptions);
      setRecentPrescriptions(statsJson.stats.recentPrescriptions ?? []);
      setActivities(actJson.activities ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isLoadingAuth) return;
    const t = window.setTimeout(() => {
      void loadDashboard();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isLoadingAuth, loadDashboard]);

  // Real-time updates via Supabase Realtime when authenticated
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !authUser) return;

    const channel = supabase
      .channel(`dashboard-${authUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "prescriptions",
          filter: `user_id=eq.${authUser.id}`,
        },
        () => {
          void loadDashboard();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [authUser, loadDashboard]);

  const userName =
    profile?.full_name?.trim() ||
    authUser?.user_metadata?.full_name ||
    authUser?.email ||
    "User";

  const recentRx = recentPrescriptions[0];
  const lastAct = activities[0];

  const summaryCards = [
    {
      label: "Total Prescriptions",
      value: String(totalPrescriptions),
      hint: totalPrescriptions === 0 ? "No prescriptions yet" : "Stored in your account",
      icon: FileText,
    },
    {
      label: "Verified Prescriptions",
      value: String(verifiedPrescriptions),
      hint: `${needsReviewPrescriptions} pending verification`,
      icon: BookmarkCheck,
    },
    {
      label: "Recent Upload",
      value: recentRx ? formatDate(recentRx.created_at) : "None yet",
      hint: recentRx ? recentRx.title : "Upload your first prescription",
      icon: Upload,
    },
    {
      label: "Last Activity",
      value: lastAct ? lastAct.activity_type.replace(/_/g, " ") : "No recent activity",
      hint: lastAct ? formatDate(lastAct.created_at) : "Waiting for first action",
      icon: Clock,
    },
  ];

  const quickAccess = [
    {
      title: "Upload Prescription",
      desc: "Upload photo for Gemini AI extraction",
      href: "/dashboard/upload",
      icon: Upload,
    },
    {
      title: "Medicine Information",
      desc: "Search verified catalog & alternatives",
      href: "/dashboard/medicines",
      icon: Pill,
    },
    {
      title: "Prescription History",
      desc: "Search, filter, and manage records",
      href: "/dashboard/history",
      icon: History,
    },
  ];

  return (
    <DashboardShell
      title="Overview"
      subtitle="Authenticated Healthcare Digitization Workspace"
      actions={
        <Link
          href="/dashboard/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B] shadow-md shadow-[#20BFD5]/20 transition hover:brightness-110 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          Upload New Prescription
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-elevated flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-8"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/30 bg-[#20BFD5]/10 px-3 py-1 text-xs font-semibold text-[#20BFD5]">
              <Activity className="h-3.5 w-3.5" />
              Patient Workspace
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-[#F1F5FA] sm:text-3xl">
              Welcome Back, {userName}!
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A7B5C9]">
              Upload a handwritten prescription photo to store it securely,
              extract readable medicine lines with Google Gemini, and verify
              every detail against your original document.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B] shadow-sm transition hover:brightness-110"
            >
              <Upload className="h-4 w-4" />
              Upload New Prescription
            </Link>
            <Link
              href="/dashboard/results"
              className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#121F33] px-5 py-2.5 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50 hover:bg-[#172840]"
            >
              View Latest Results
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>

        <div className="glass-card flex flex-col justify-between rounded-3xl p-4 lg:col-span-4">
          <DashboardMini3D />
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#A7B5C9]">
            <span className="font-semibold text-[#F1F5FA]">
              Health Core Monitor
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-400">
              <ShieldCheck className="h-3 w-3" /> Verification Enforced
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <p className="font-bold">Could not load dashboard data</p>
            <p className="mt-0.5 text-xs text-red-200/85">{error}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card rounded-2xl p-5 transition hover:border-[#20BFD5]/40 hover:bg-[#172840]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    {card.label}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#20BFD5]/25 bg-[#20BFD5]/15 text-[#20BFD5]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 truncate text-xl font-extrabold text-[#F1F5FA] capitalize">
                  {card.value}
                </p>
                <p className="mt-1 truncate text-xs text-[#A7B5C9]">
                  {card.hint}
                </p>
              </motion.div>
            );
          })}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="glass-card rounded-3xl p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#F1F5FA]">
                Recent Prescriptions
              </h3>
              <p className="text-xs text-[#A7B5C9]">
                Your latest prescription uploads from PostgreSQL
              </p>
            </div>
            <Link
              href="/dashboard/history"
              className="text-xs font-semibold text-[#20BFD5] hover:underline"
            >
              View All History →
            </Link>
          </div>

          {loading ? (
            <div className="mt-5 space-y-3">
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </div>
          ) : recentPrescriptions.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#24364D] bg-[#0D1628]/70 p-8 text-center">
              <FileText className="mx-auto h-10 w-10 text-[#24364D]" />
              <p className="mt-3 text-base font-bold text-[#F1F5FA]">
                No prescriptions yet.
              </p>
              <p className="mt-1 text-xs text-[#A7B5C9]">
                Upload your first prescription to begin digitization and verification.
              </p>
              <Link
                href="/dashboard/upload"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B]"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload your first prescription
              </Link>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#24364D] text-xs uppercase tracking-wider text-[#A7B5C9]">
                    <th className="pb-3 font-semibold">Prescription</th>
                    <th className="pb-3 font-semibold">Uploaded</th>
                    <th className="pb-3 font-semibold">Medicines</th>
                    <th className="pb-3 font-semibold">Extraction</th>
                    <th className="pb-3 font-semibold">Verification</th>
                    <th className="pb-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24364D]/60">
                  {recentPrescriptions.map((rx) => {
                    const verified = rx.verification_status === "verified";
                    return (
                      <tr
                        key={rx.id}
                        className="transition hover:bg-[#172840]/60"
                      >
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#F1F5FA]">
                            {rx.title}
                          </p>
                          <p className="text-xs text-[#A7B5C9]">
                            {rx.doctor_name || "Doctor not identified"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#A7B5C9]">
                          {formatDate(rx.created_at)}
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-[#F1F5FA]">
                          {rx.prescription_medicines?.length ?? 0} items
                        </td>
                        <td className="py-3.5 pr-4 text-xs capitalize text-[#A7B5C9]">
                          {rx.extraction_status}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${verified
                              ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                              : "border border-amber-500/30 bg-amber-500/15 text-amber-300"
                              }`}
                          >
                            {verified ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {rx.verification_status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            href={`/dashboard/results/${rx.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#24364D] bg-[#0D1628] px-3 py-1.5 text-xs font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5] hover:text-[#20BFD5]"
                          >
                            Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6 xl:col-span-4">
          <div className="glass-card rounded-3xl p-6">
            <h3 className="text-lg font-bold text-[#F1F5FA]">Recent Activity</h3>
            {loading ? (
              <div className="mt-4">
                <SkeletonCard lines={2} />
              </div>
            ) : activities.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-[#24364D] bg-[#0D1628]/70 p-4 text-center text-xs text-[#A7B5C9]">
                No recent activity.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {activities.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-2xl border border-[#24364D] bg-[#0D1628]/80 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold capitalize text-[#F1F5FA]">
                        {act.activity_type.replace(/_/g, " ")}
                      </p>
                      <span className="text-[10px] text-[#A7B5C9]">
                        {formatDate(act.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A7B5C9]">
                      {act.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-3xl p-6">
            <h3 className="text-lg font-bold text-[#F1F5FA]">Quick Access</h3>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
              {quickAccess.map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.title}
                    href={q.href}
                    className="group flex items-center gap-3 rounded-2xl border border-[#24364D] bg-[#0D1628]/80 p-3 transition hover:border-[#20BFD5]/50 hover:bg-[#172840]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#20BFD5]/15 text-[#20BFD5] transition group-hover:bg-[#20BFD5] group-hover:text-[#080E1B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#F1F5FA]">
                        {q.title}
                      </p>
                      <p className="truncate text-xs text-[#A7B5C9]">
                        {q.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <SafetyBanner variant="notice" />
      </div>
    </DashboardShell>
  );
}
