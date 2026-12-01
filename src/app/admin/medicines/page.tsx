"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Search,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { useApp } from "@/context/AppContext";
import type {
  MedicineCatalogItem,
  MedicineDataSource,
  MedicineImportRun,
} from "@/types/prescription";

export default function AdminMedicinesPage() {
  const { isAuthenticated, isLoadingAuth, profile, showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [catalogCount, setCatalogCount] = useState(0);
  const [sources, setSources] = useState<MedicineDataSource[]>([]);
  const [importRuns, setImportRuns] = useState<MedicineImportRun[]>([]);
  const [catalogItems, setCatalogItems] = useState<MedicineCatalogItem[]>([]);
  const [search, setSearch] = useState("");

  const [sourceName, setSourceName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceType, setSourceType] = useState("authorized_csv");
  const [permissionStatus, setPermissionStatus] = useState("permitted");
  const [updateExisting, setUpdateExisting] = useState(true);
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [latestReport, setLatestReport] = useState<{
    totalRows: number;
    insertedCount: number;
    updatedCount: number;
    rejectedCount: number;
    rejectedRows: Array<{ rowNumber: number; reason: string }>;
  } | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!isAuthenticated || profile?.role !== "admin") {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [statusRes, searchRes] = await Promise.all([
        fetch("/api/admin/medicines/import-status", { cache: "no-store" }),
        fetch(
          `/api/medicines/search${
            search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""
          }`,
          { cache: "no-store" }
        ),
      ]);

      const statusJson = await statusRes.json();
      const searchJson = await searchRes.json();

      if (!statusRes.ok) {
        setError(statusJson.error || "Failed to load admin import status.");
        return;
      }

      setCatalogCount(statusJson.catalogCount ?? 0);
      setSources(statusJson.sources ?? []);
      setImportRuns(statusJson.importRuns ?? []);
      setCatalogItems(searchJson.medicines ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin catalog."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, profile?.role, search]);

  useEffect(() => {
    if (isLoadingAuth) return;
    const t = window.setTimeout(() => {
      void loadAdminData();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isLoadingAuth, loadAdminData]);

  const handleCsvFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceName.trim() || !csvText.trim()) {
      showToast({
        title: "Missing fields",
        description: "Provide an authorized source name and CSV content.",
        variant: "error",
      });
      return;
    }

    setImporting(true);
    setLatestReport(null);
    try {
      const res = await fetch("/api/admin/medicines/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_name: sourceName.trim(),
          source_url: sourceUrl.trim() || null,
          source_type: sourceType,
          permission_status: permissionStatus,
          update_existing: updateExisting,
          csv_text: csvText,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Import failed",
          description: json.error || "CSV import rejected.",
          variant: "error",
        });
        return;
      }

      setLatestReport(json.report);
      showToast({
        title: "Import completed",
        description: `Inserted: ${json.report.insertedCount}, Updated: ${json.report.updatedCount}, Rejected: ${json.report.rejectedCount}`,
        variant: json.report.rejectedCount > 0 ? "warning" : "success",
      });
      void loadAdminData();
    } finally {
      setImporting(false);
    }
  };

  return (
    <DashboardShell
      title="Admin Medicine Catalog & CSV Import"
      subtitle="Import verified, permitted medicine records and audit data sources"
    >
      {profile && profile.role !== "admin" ? (
        <div className="glass-card mx-auto max-w-2xl rounded-3xl border border-red-500/35 p-8 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-400" />
          <h2 className="mt-4 text-xl font-bold text-[#F1F5FA]">
            Administrator Access Required
          </h2>
          <p className="mt-2 text-sm text-[#A7B5C9]">
            Only accounts with the <code>admin</code> role in PostgreSQL may
            import or modify verified medicine catalog records.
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

          {/* Summary Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-5">
              <p className="text-xs font-semibold uppercase text-[#A7B5C9]">
                Catalog Records
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#F1F5FA]">
                {catalogCount}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-5">
              <p className="text-xs font-semibold uppercase text-[#A7B5C9]">
                Registered Data Sources
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#20BFD5]">
                {sources.length}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-5">
              <p className="text-xs font-semibold uppercase text-[#A7B5C9]">
                Import Runs Logged
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#398BFF]">
                {importRuns.length}
              </p>
            </div>
          </div>

          {/* CSV Import Form */}
          <form
            onSubmit={handleImportSubmit}
            className="glass-card rounded-3xl p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-5 w-5 text-[#20BFD5]" />
              <div>
                <h2 className="text-lg font-bold text-[#F1F5FA]">
                  Import Authorized Medicine CSV
                </h2>
                <p className="text-xs text-[#A7B5C9]">
                  Required columns: <code>brand_name</code>,{" "}
                  <code>generic_name</code>, <code>active_ingredients</code>,{" "}
                  <code>strength</code>, <code>dosage_form</code>,{" "}
                  <code>manufacturer</code>, <code>registration_number</code>,{" "}
                  <code>pack_size</code>, <code>source_reference</code>.
                  Optional: <code>release_formulation</code>,{" "}
                  <code>route_of_administration</code>, <code>price</code>,{" "}
                  <code>currency</code>, <code>effective_date</code>.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[#A7B5C9]">
                  Source Name *
                </label>
                <input
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g., Authorized Manufacturer Registry"
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2 text-sm text-[#F1F5FA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#A7B5C9]">
                  Source URL (Optional)
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2 text-sm text-[#F1F5FA]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#A7B5C9]">
                  Source Type
                </label>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2 text-sm text-[#F1F5FA]"
                >
                  <option value="authorized_csv">Authorized CSV</option>
                  <option value="official_registry">Official Registry</option>
                  <option value="licensed_provider">Licensed Provider</option>
                  <option value="public_dataset">Permitted Public Dataset</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#A7B5C9]">
                  Permission Status
                </label>
                <select
                  value={permissionStatus}
                  onChange={(e) => setPermissionStatus(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2 text-sm text-[#F1F5FA]"
                >
                  <option value="permitted">Permitted</option>
                  <option value="review_required">Review Required</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]">
                <Upload className="h-4 w-4 text-[#20BFD5]" />
                Load CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleCsvFile(f);
                  }}
                />
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#A7B5C9]">
                <input
                  type="checkbox"
                  checked={updateExisting}
                  onChange={(e) => setUpdateExisting(e.target.checked)}
                  className="h-4 w-4 accent-[#20BFD5]"
                />
                Update existing records matching registration_number
              </label>
            </div>

            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste validated CSV rows here or load a .csv file above..."
              className="w-full rounded-2xl border border-[#24364D] bg-[#0D1628] p-3.5 font-mono text-xs text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
            />

            <button
              type="submit"
              disabled={importing}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B] hover:brightness-110 disabled:opacity-50"
            >
              <Database className="h-4 w-4" />
              {importing ? "Validating & Importing..." : "Validate & Import CSV"}
            </button>
          </form>

          {latestReport && (
            <div className="glass-elevated rounded-3xl p-6">
              <div className="flex items-center gap-2 text-base font-bold text-[#F1F5FA]">
                <CheckCircle2 className="h-5 w-5 text-[#20BFD5]" />
                Import Report
              </div>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                Total Rows: <strong>{latestReport.totalRows}</strong> •
                Inserted:{" "}
                <strong className="text-emerald-300">
                  {latestReport.insertedCount}
                </strong>{" "}
                • Updated:{" "}
                <strong className="text-[#20BFD5]">
                  {latestReport.updatedCount}
                </strong>{" "}
                • Rejected:{" "}
                <strong className="text-red-300">
                  {latestReport.rejectedCount}
                </strong>
              </p>

              {latestReport.rejectedRows.length > 0 && (
                <div className="mt-4 max-h-52 space-y-2 overflow-y-auto rounded-2xl border border-red-500/30 bg-red-950/25 p-4 text-xs text-red-200">
                  {latestReport.rejectedRows.map((rej, idx) => (
                    <p key={idx}>
                      <strong>Row {rej.rowNumber}:</strong> {rej.reason}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Catalog Search & Sources */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-card rounded-3xl p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-bold text-[#F1F5FA]">
                  Catalog Records
                </h3>
                <div className="relative w-64">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#A7B5C9]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter catalog..."
                    className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-2 pl-8 pr-3 text-xs text-[#F1F5FA]"
                  />
                </div>
              </div>
              {loading ? (
                <div className="mt-4">
                  <SkeletonCard lines={3} />
                </div>
              ) : catalogItems.length === 0 ? (
                <p className="mt-4 text-sm text-[#A7B5C9]">
                  Catalog is currently empty.
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  {catalogItems.slice(0, 12).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#F1F5FA]">
                          {item.brand_name} ({item.strength})
                        </p>
                        <p className="text-[#A7B5C9]">
                          {item.generic_name} • Reg #{item.registration_number}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#121F33] px-2.5 py-0.5 font-semibold capitalize text-[#20BFD5]">
                        {item.verification_status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card rounded-3xl p-6 lg:col-span-5">
              <h3 className="text-base font-bold text-[#F1F5FA]">
                Data Sources &amp; Recent Imports
              </h3>
              {sources.length === 0 ? (
                <p className="mt-4 text-xs text-[#A7B5C9]">
                  No data sources synced yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {sources.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#24364D] bg-[#0D1628] p-3 text-xs"
                    >
                      <p className="font-bold text-[#F1F5FA]">
                        {s.source_name}
                      </p>
                      <p className="mt-0.5 text-[#A7B5C9]">
                        Permission: {s.permission_status} • Status:{" "}
                        {s.sync_status}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
