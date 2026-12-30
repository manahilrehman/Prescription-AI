"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  FileText,
  Pill,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { useApp } from "@/context/AppContext";

interface AdminStats {
  totalUsers: number;
  adminCount: number;
  totalPrescriptions: number;
  totalMedicinesExtracted: number;
  totalActivities: number;
  verifiedPrescriptions: number;
  completedScans: number;
  failedScans: number;
  catalogCount: number;
}

interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
  prescription_count: number;
  last_activity: string;
  last_activity_at: string | null;
}

interface AdminPrescriptionRow {
  id: string;
  title: string;
  doctor_name: string | null;
  owner_name: string;
  owner_email: string;
  medicine_count: number;
  extraction_status: string;
  verification_status: string;
  created_at: string;
}

interface AdminActivityRow {
  id: string;
  user_name: string;
  user_email: string;
  activity_type: string;
  description: string;
  created_at: string;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminDashboardPage() {
  const { isAuthenticated, isLoadingAuth, profile } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [prescriptions, setPrescriptions] = useState<AdminPrescriptionRow[]>(
    []
  );
  const [activities, setActivities] = useState<AdminActivityRow[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [activeTab, setActiveTab] = useState<
    "users" | "prescriptions" | "activity"
  >("users");

  const loadOverview = useCallback(async () => {
    if (!isAuthenticated || profile?.role !== "admin") {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load admin dashboard.");
        return;
      }
      setStats(json.stats as AdminStats);
      setUsers((json.users ?? []) as AdminUserRow[]);
      setPrescriptions((json.prescriptions ?? []) as AdminPrescriptionRow[]);
      setActivities((json.activities ?? []) as AdminActivityRow[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin overview."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, profile?.role]);

  useEffect(() => {
    if (isLoadingAuth) return;
    const t = window.setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isLoadingAuth, loadOverview]);

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle="Live overview of registered users, prescriptions, and system activity"
      actions={
        profile?.role === "admin" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#24364D] bg-[#121F33] px-3 py-2 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#20BFD5] ${
                  loading ? "animate-spin" : ""
                }`}
              />
              Refresh
            </button>
            <Link
              href="/admin/medicines"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#398BFF]/40 bg-[#398BFF]/15 px-3.5 py-2 text-xs font-semibold text-[#398BFF] hover:bg-[#398BFF]/25"
            >
              <Database className="h-3.5 w-3.5" />
              CSV Catalog
            </Link>
          </div>
        ) : null
      }
    >
      {profile && profile.role !== "admin" ? (
        <div className="glass-card mx-auto max-w-2xl rounded-3xl border border-red-500/35 p-8 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-400" />
          <h2 className="mt-4 text-xl font-bold text-[#F1F5FA]">
            Administrator Access Required
          </h2>
          <p className="mt-2 text-sm text-[#A7B5C9]">
            Only accounts with the <code>admin</code> role can view users and
            system-wide activity.
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-6xl space-y-6">
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Top KPI Cards */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="glass-3d rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Total Users
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#20BFD5]/15 text-[#20BFD5]">
                    <Users className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
                  {stats?.totalUsers ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#A7B5C9]">
                  {stats?.adminCount ?? 0} admin account(s)
                </p>
              </div>

              <div className="glass-3d rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Total Prescriptions
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#398BFF]/15 text-[#398BFF]">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
                  {stats?.totalPrescriptions ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#A7B5C9]">
                  {stats?.completedScans ?? 0} completed •{" "}
                  {stats?.failedScans ?? 0} failed
                </p>
              </div>

              <div className="glass-3d rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    Extracted Medicines
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Pill className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
                  {stats?.totalMedicinesExtracted ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#A7B5C9]">
                  {stats?.verifiedPrescriptions ?? 0} verified record(s)
                </p>
              </div>

              <div className="glass-3d rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]">
                    User Activities
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                    <Activity className="h-4.5 w-4.5" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
                  {stats?.totalActivities ?? 0}
                </p>
                <p className="mt-1 text-xs text-[#A7B5C9]">
                  CSV catalog: {stats?.catalogCount ?? 0} item(s)
                </p>
              </div>
            </div>
          )}

          {/* Tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("users")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === "users"
                    ? "bg-gradient-to-r from-[#20BFD5] to-[#398BFF] text-[#080E1B]"
                    : "border border-[#24364D] bg-[#121F33] text-[#A7B5C9] hover:text-[#F1F5FA]"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Users ({users.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("prescriptions")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === "prescriptions"
                    ? "bg-gradient-to-r from-[#20BFD5] to-[#398BFF] text-[#080E1B]"
                    : "border border-[#24364D] bg-[#121F33] text-[#A7B5C9] hover:text-[#F1F5FA]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                All Prescriptions ({prescriptions.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("activity")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === "activity"
                    ? "bg-gradient-to-r from-[#20BFD5] to-[#398BFF] text-[#080E1B]"
                    : "border border-[#24364D] bg-[#121F33] text-[#A7B5C9] hover:text-[#F1F5FA]"
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Activity Log ({activities.length})
              </button>
            </div>

            {activeTab === "users" && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#A7B5C9]" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name or email..."
                  className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-2 pl-8 pr-3 text-xs text-[#F1F5FA] placeholder-[#A7B5C9]/60 outline-none focus:border-[#20BFD5]"
                />
              </div>
            )}
          </div>

          {/* Tab Panels */}
          <div className="glass-3d rounded-3xl p-5 sm:p-6">
            {activeTab === "users" && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#24364D] text-[11px] uppercase tracking-wider text-[#A7B5C9]">
                      <th className="pb-3 font-semibold">User</th>
                      <th className="pb-3 font-semibold">Role</th>
                      <th className="pb-3 font-semibold">Joined</th>
                      <th className="pb-3 font-semibold">Scans</th>
                      <th className="pb-3 font-semibold">Latest Activity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#24364D]/60">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-[#A7B5C9]"
                        >
                          No users found.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#172840]/50">
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-[#F1F5FA]">
                              {u.full_name}
                            </p>
                            <p className="text-[#A7B5C9]">{u.email}</p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold capitalize ${
                                u.role === "admin"
                                  ? "border-[#398BFF]/40 bg-[#398BFF]/15 text-[#398BFF]"
                                  : "border-[#24364D] bg-[#0D1628] text-[#A7B5C9]"
                              }`}
                            >
                              {u.role === "admin" && (
                                <ShieldCheck className="h-3 w-3" />
                              )}
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 text-[#A7B5C9]">
                            {formatShortDate(u.created_at)}
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-[#20BFD5]">
                            {u.prescription_count}
                          </td>
                          <td className="py-3.5">
                            <p className="max-w-xs truncate text-[#F1F5FA]/90">
                              {u.last_activity}
                            </p>
                            {u.last_activity_at && (
                              <p className="text-[10px] text-[#A7B5C9]">
                                {formatDateTime(u.last_activity_at)}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "prescriptions" && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#24364D] text-[11px] uppercase tracking-wider text-[#A7B5C9]">
                      <th className="pb-3 font-semibold">Prescription</th>
                      <th className="pb-3 font-semibold">Uploaded By</th>
                      <th className="pb-3 font-semibold">Medicines</th>
                      <th className="pb-3 font-semibold">Scan Status</th>
                      <th className="pb-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#24364D]/60">
                    {prescriptions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-[#A7B5C9]"
                        >
                          No prescriptions uploaded yet.
                        </td>
                      </tr>
                    ) : (
                      prescriptions.map((rx) => (
                        <tr key={rx.id} className="hover:bg-[#172840]/50">
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-[#F1F5FA]">
                              {rx.title}
                            </p>
                            <p className="text-[#A7B5C9]">
                              {rx.doctor_name || "Doctor not listed"}
                            </p>
                          </td>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-[#F1F5FA]">
                              {rx.owner_name}
                            </p>
                            <p className="text-[#A7B5C9]">{rx.owner_email}</p>
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-[#20BFD5]">
                            {rx.medicine_count}
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold capitalize ${
                                rx.extraction_status === "completed"
                                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                                  : rx.extraction_status === "failed"
                                  ? "border-red-500/35 bg-red-500/15 text-red-300"
                                  : "border-amber-500/35 bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {rx.extraction_status === "completed" && (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              {rx.extraction_status}
                            </span>
                          </td>
                          <td className="py-3.5 text-[#A7B5C9]">
                            {formatDateTime(rx.created_at)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "activity" && (
              <div className="space-y-2.5">
                {activities.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#A7B5C9]">
                    No user activity recorded yet.
                  </p>
                ) : (
                  activities.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-[#24364D] bg-[#0D1628] p-3.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#F1F5FA]">
                            {act.user_name}
                          </span>
                          <span className="text-[#A7B5C9]">
                            ({act.user_email})
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                              act.activity_type.includes("fail")
                                ? "border-red-500/35 bg-red-500/15 text-red-300"
                                : "border-[#20BFD5]/35 bg-[#20BFD5]/10 text-[#20BFD5]"
                            }`}
                          >
                            {act.activity_type.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-[#A7B5C9]">{act.description}</p>
                      </div>
                      <span className="shrink-0 text-[10px] text-[#A7B5C9]">
                        {formatDateTime(act.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
