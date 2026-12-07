"use client";

/**
 * PRESCRIPTION HISTORY PAGE (/dashboard/history)
 * Search, filter, sort, view, and delete previously uploaded prescriptions.
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  History,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Modal } from "@/components/ui/Modal";
import { SafetyBanner } from "@/components/ui/SafetyBanner";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { useApp } from "@/context/AppContext";
import type { Prescription } from "@/types/prescription";

export default function PrescriptionHistoryPage() {
  const { isAuthenticated, isLoadingAuth, showToast } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [total, setTotal] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Prescription | null>(null);

  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        sort: sortBy,
        status: statusFilter,
      });
      if (search.trim()) params.set("search", search.trim());
      if (fromDate) params.set("from", fromDate);

      const res = await fetch(`/api/prescriptions?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load prescription history.");
        return;
      }
      setPrescriptions(json.prescriptions ?? []);
      setTotal(json.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load history."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page, sortBy, statusFilter, search, fromDate]);

  useEffect(() => {
    if (isLoadingAuth) return;
    const t = window.setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isLoadingAuth, loadHistory]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const res = await fetch(`/api/prescriptions/${pendingDelete.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      showToast({
        title: "Delete failed",
        description: json.error || "Could not delete prescription.",
        variant: "error",
      });
      return;
    }
    showToast({
      title: "Prescription deleted",
      description: `"${pendingDelete.title}" was deleted.`,
      variant: "info",
    });
    setPendingDelete(null);
    void loadHistory();
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <DashboardShell
      title="Prescription History"
      subtitle="Search, filter, and manage your saved digital prescriptions"
      actions={
        <Link
          href="/dashboard/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B] shadow-sm transition hover:brightness-110 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          New Upload
        </Link>
      }
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="glass-card rounded-3xl p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#A7B5C9]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search title, doctor, or clinic..."
                className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-2.5 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/60 outline-none focus:border-[#20BFD5]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by verification status"
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(e.target.value);
                }}
                className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
              >
                <option value="all">All Verification Statuses</option>
                <option value="verified">Verified</option>
                <option value="needs_review">Needs Review</option>
                <option value="unverified">Unverified</option>
              </select>
            </div>

            <div className="flex items-center gap-2 md:col-span-3">
              <Calendar className="h-4 w-4 shrink-0 text-[#20BFD5]" />
              <input
                type="date"
                aria-label="Filter from date"
                value={fromDate}
                onChange={(e) => {
                  setPage(1);
                  setFromDate(e.target.value);
                }}
                className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <ArrowUpDown className="h-4 w-4 shrink-0 text-[#20BFD5]" />
              <select
                aria-label="Sort prescriptions"
                value={sortBy}
                onChange={(e) => {
                  setPage(1);
                  setSortBy(e.target.value);
                }}
                className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={2} />
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#24364D] bg-[#0D1628] text-[#20BFD5]">
              <History className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-[#F1F5FA]">
              No prescriptions yet.
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#A7B5C9]">
              {search || statusFilter !== "all" || fromDate
                ? "No records matched your current filters."
                : "Upload your first prescription to start building your digital archive."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {(search || statusFilter !== "all" || fromDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                    setFromDate("");
                  }}
                  className="rounded-xl border border-[#24364D] bg-[#0D1628] px-5 py-2.5 text-sm font-semibold text-[#F1F5FA]"
                >
                  Clear Filters
                </button>
              )}
              <Link
                href="/dashboard/upload"
                className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B]"
              >
                Upload your first prescription
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4">
              {prescriptions.map((rx, idx) => {
                const verified = rx.verification_status === "verified";
                return (
                  <motion.div
                    key={rx.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-5 transition hover:border-[#20BFD5]/45 hover:bg-[#172840] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          verified
                            ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-400"
                            : "border border-[#20BFD5]/30 bg-[#20BFD5]/15 text-[#20BFD5]"
                        }`}
                      >
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#F1F5FA]">
                            {rx.title}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              verified
                                ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                                : "border border-amber-500/35 bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {verified ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {rx.verification_status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#A7B5C9]">
                          {rx.doctor_name || "Doctor not identified"} • Uploaded{" "}
                          {new Date(rx.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}{" "}
                          •{" "}
                          <strong className="text-[#F1F5FA]">
                            {rx.prescription_medicines?.length ?? 0} medicines
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                      <Link
                        href={`/dashboard/results/${rx.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B] transition hover:brightness-110"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(rx)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-[#24364D] bg-[#0D1628] px-4 py-3 text-xs text-[#A7B5C9]">
                <span>
                  Page {page} of {totalPages} ({total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-[#24364D] bg-[#121F33] px-3 py-1.5 font-semibold text-[#F1F5FA] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-[#24364D] bg-[#121F33] px-3 py-1.5 font-semibold text-[#F1F5FA] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <SafetyBanner variant="notice" />
      </div>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Prescription Record?"
        subtitle="This permanently deletes the prescription record and its private image."
      >
        <p className="text-sm text-[#A7B5C9]">
          Are you sure you want to delete{" "}
          <strong className="text-[#F1F5FA]">{pendingDelete?.title}</strong>?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setPendingDelete(null)}
            className="rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2 text-sm font-semibold text-[#F1F5FA]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
          >
            Yes, Delete Record
          </button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
