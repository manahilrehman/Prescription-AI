"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Pill,
  Printer,
  RefreshCw,
  Save,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Modal } from "@/components/ui/Modal";
import { SafetyBanner } from "@/components/ui/SafetyBanner";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { useApp } from "@/context/AppContext";
import {
  MEDICAL_SAFETY_NOTICE,
  UNCLEAR_TEXT_FALLBACK,
} from "@/lib/constants/safety";
import type { Prescription, PrescriptionMedicine } from "@/types/prescription";

export function ResultsView({ prescriptionId }: { prescriptionId?: string }) {
  const router = useRouter();
  const { isAuthenticated, isLoadingAuth, showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<Prescription | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<PrescriptionMedicine>>({});
  const [saving, setSaving] = useState(false);
  const [reprocessing, setReprocessing] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadRecord = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      let targetId = prescriptionId;

      if (!targetId) {
        const listRes = await fetch("/api/prescriptions?pageSize=1", {
          cache: "no-store",
        });
        const listJson = await listRes.json();
        if (!listRes.ok) {
          setError(listJson.error || "Failed to load prescriptions.");
          return;
        }
        targetId = listJson.prescriptions?.[0]?.id;
        if (!targetId) {
          setRecord(null);
          return;
        }
      }

      const res = await fetch(`/api/prescriptions/${targetId}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load prescription details.");
        return;
      }
      setRecord(json.prescription as Prescription);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load prescription."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, prescriptionId]);

  useEffect(() => {
    if (isLoadingAuth) return;
    const t = window.setTimeout(() => {
      void loadRecord();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isLoadingAuth, loadRecord]);

  const startEdit = (med: PrescriptionMedicine) => {
    setEditingId(med.id);
    setDraft({
      confirmed_medicine_name:
        med.confirmed_medicine_name ?? med.extracted_name ?? "",
      generic_name: med.generic_name ?? "",
      strength: med.strength ?? "",
      dosage_form: med.dosage_form ?? "",
      dosage: med.dosage ?? "",
      frequency: med.frequency ?? "",
      timing: med.timing ?? "",
      instructions: med.instructions ?? "",
      user_verified: med.user_verified,
    });
  };

  const saveMedicineEdit = async (med: PrescriptionMedicine) => {
    if (!record) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/prescriptions/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medicines: [
            {
              id: med.id,
              confirmed_medicine_name:
                draft.confirmed_medicine_name?.trim() || null,
              generic_name: draft.generic_name?.trim() || null,
              strength: draft.strength?.trim() || null,
              dosage_form: draft.dosage_form?.trim() || null,
              dosage: draft.dosage?.trim() || null,
              frequency: draft.frequency?.trim() || null,
              timing: draft.timing?.trim() || null,
              instructions: draft.instructions?.trim() || null,
              user_verified: Boolean(draft.user_verified),
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Save failed",
          description: json.error || "Could not update medicine entry.",
          variant: "error",
        });
        return;
      }
      setRecord((prev) =>
        prev
          ? {
            ...json.prescription,
            signed_image_url: prev.signed_image_url,
          }
          : json.prescription
      );
      setEditingId(null);
      showToast({
        title: "Changes saved",
        description: "Medicine row updated in database.",
        variant: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleRowVerified = async (med: PrescriptionMedicine) => {
    if (!record) return;
    setSaving(true);
    try {
      const nextVerified = !med.user_verified;
      const confirmedName =
        med.confirmed_medicine_name || med.extracted_name || null;
      if (nextVerified && !confirmedName) {
        showToast({
          title: "Medicine name required",
          description:
            "Edit this row and enter the confirmed medicine name before marking verified.",
          variant: "warning",
        });
        return;
      }

      const res = await fetch(`/api/prescriptions/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medicines: [
            {
              id: med.id,
              confirmed_medicine_name: confirmedName,
              user_verified: nextVerified,
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Update failed",
          description: json.error || "Failed to update verification flag.",
          variant: "error",
        });
        return;
      }
      setRecord((prev) =>
        prev
          ? { ...json.prescription, signed_image_url: prev.signed_image_url }
          : json.prescription
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPrescription = async () => {
    if (!record) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/prescriptions/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm_verification: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Verification incomplete",
          description:
            json.error ||
            "Verify every extracted medicine row before confirming the prescription.",
          variant: "warning",
        });
        return;
      }
      setRecord((prev) =>
        prev
          ? { ...json.prescription, signed_image_url: prev.signed_image_url }
          : json.prescription
      );
      showToast({
        title: "Prescription verified",
        description: "Confirmed and saved as user-verified.",
        variant: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRetryProcessing = async () => {
    if (!record) return;
    setReprocessing(true);
    try {
      const res = await fetch(`/api/prescriptions/${record.id}/process`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        showToast({
          title: "Processing failed",
          description: json.error || "Could not re-process prescription.",
          variant: "error",
        });
        return;
      }
      await loadRecord();
      showToast({
        title: "Prescription processed",
        description: "Review and verify the newly extracted entries.",
        variant: "info",
      });
    } finally {
      setReprocessing(false);
    }
  };

  const handleDelete = async () => {
    if (!record) return;
    const res = await fetch(`/api/prescriptions/${record.id}`, {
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
      description: `"${record.title}" was deleted.`,
      variant: "info",
    });
    setDeleteOpen(false);
    router.push("/dashboard/history");
  };

  const handleDownloadSummary = () => {
    if (!record) return;
    const meds = record.prescription_medicines ?? [];
    const lines = [
      `PRESCRIPTION AI — DIGITAL PRESCRIPTION SUMMARY`,
      `==================================================`,
      `Title: ${record.title}`,
      `Doctor: ${record.doctor_name ?? "Not identified"}`,
      `Clinic: ${record.clinic_name ?? "Not identified"}`,
      `Prescription Date: ${record.prescription_date ?? "Not identified"}`,
      `Uploaded: ${new Date(record.created_at).toLocaleString()}`,
      `Verification Status: ${record.verification_status}`,
      ``,
      `EXTRACTED MEDICINES:`,
      ...meds.map(
        (m, i) =>
          `${i + 1}. ${m.confirmed_medicine_name || m.extracted_name || UNCLEAR_TEXT_FALLBACK} | Generic: ${m.generic_name || "Unidentified"
          } | Strength: ${m.strength || "Unidentified"} | Form: ${m.dosage_form || "Unidentified"
          } | Dosage/Instructions: ${m.instructions || m.dosage || UNCLEAR_TEXT_FALLBACK
          } | Timing: ${m.timing || "Unidentified"} | User Verified: ${m.user_verified ? "Yes" : "No"
          }`
      ),
      ``,
      `MEDICAL SAFETY NOTICE:`,
      MEDICAL_SAFETY_NOTICE,
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${record.id}-digital-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <DashboardShell title="Digital Prescription Results">
        <div className="mx-auto max-w-6xl space-y-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={5} />
        </div>
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell title="Digital Prescription Results">
        <div className="glass-card mx-auto max-w-2xl rounded-3xl border border-red-500/35 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <h2 className="mt-4 text-xl font-bold text-[#F1F5FA]">
            Could Not Load Prescription
          </h2>
          <p className="mt-2 text-sm text-red-200">{error}</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B]"
          >
            Return to Dashboard
          </Link>
        </div>
      </DashboardShell>
    );
  }

  if (!record) {
    return (
      <DashboardShell title="Digital Prescription Results">
        <div className="glass-card mx-auto max-w-2xl rounded-3xl p-10 text-center">
          <FileText className="mx-auto h-12 w-12 text-[#20BFD5]" />
          <h2 className="mt-4 text-xl font-bold text-[#F1F5FA]">
            No Prescriptions Yet
          </h2>
          <p className="mt-2 text-sm text-[#A7B5C9]">
            Upload your first prescription image to view extracted digital
            results here.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/dashboard/upload"
              className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B]"
            >
              Upload Prescription
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-[#24364D] bg-[#121F33] px-5 py-2.5 text-sm font-semibold text-[#F1F5FA]"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const medicines = record.prescription_medicines ?? [];
  const latestProc = record.prescription_processing?.[0];
  const metadataItems = [
    record.doctor_name
      ? { label: "Doctor", value: record.doctor_name }
      : null,
    record.clinic_name
      ? { label: "Clinic", value: record.clinic_name }
      : null,
    record.prescription_date
      ? { label: "Prescription Date", value: record.prescription_date }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  return (
    <DashboardShell
      title="Digital Prescription Results"
      subtitle="Verify extracted fields side-by-side against your original prescription"
      actions={
        <Link
          href="/dashboard"
          className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[#24364D] bg-[#121F33] px-3.5 py-2 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Dashboard
        </Link>
      }
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <SafetyBanner variant="notice" />

        {record.extraction_status === "failed" && (
          <div className="rounded-2xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">AI Extraction Failed</p>
                <p className="mt-1 text-xs">
                  {latestProc?.error_message ||
                    "Processing failed. Check your Gemini configuration and retry."}
                </p>
              </div>
              <button
                type="button"
                disabled={reprocessing}
                onClick={() => void handleRetryProcessing()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-400 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${reprocessing ? "animate-spin" : ""}`}
                />
                {reprocessing ? "Retrying..." : "Retry Processing"}
              </button>
            </div>
          </div>
        )}

        {/* Header & Original Image Preview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="glass-card print-only-full rounded-3xl p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${record.verification_status === "verified"
                  ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                  : "border border-amber-500/35 bg-amber-500/15 text-amber-300"
                  }`}
              >
                {record.verification_status === "verified" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {record.verification_status === "verified"
                  ? "User Verified"
                  : "Unverified AI Extraction"}
              </span>
              <span className="rounded-full border border-[#24364D] bg-[#0D1628] px-3 py-1 text-xs font-semibold capitalize text-[#A7B5C9]">
                Extraction: {record.extraction_status}
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-extrabold text-[#F1F5FA]">
              {record.title}
            </h2>

            {metadataItems.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-[#A7B5C9] sm:grid-cols-3">
                {metadataItems.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-[#24364D] bg-[#0D1628] p-3"
                  >
                    <p className="text-[10px] uppercase text-[#A7B5C9]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 font-semibold text-[#F1F5FA]">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="no-print mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={saving || record.verification_status === "verified"}
                onClick={() => void handleConfirmPrescription()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2.5 text-xs font-bold text-[#080E1B] shadow-sm transition hover:brightness-110 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {record.verification_status === "verified"
                  ? "Confirmed Verified"
                  : "Confirm Extracted Information"}
              </button>
              <button
                type="button"
                onClick={handleDownloadSummary}
                className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2.5 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
              >
                <Download className="h-4 w-4 text-[#20BFD5]" />
                Download Summary
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2.5 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
              >
                <Printer className="h-4 w-4 text-[#20BFD5]" />
                Print Summary
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </div>
          </div>

          {/* Original Image Side Panel */}
          <div className="no-print glass-card flex flex-col justify-between rounded-3xl p-4 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#F1F5FA]">
                Original Prescription Image
              </h3>
              {record.signed_image_url && (
                <button
                  type="button"
                  onClick={() => setImageModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#20BFD5] hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Zoom
                </button>
              )}
            </div>
            {record.signed_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={record.signed_image_url}
                alt="Original prescription"
                onClick={() => setImageModalOpen(true)}
                className="mt-3 max-h-48 w-full cursor-pointer rounded-2xl border border-[#24364D] bg-[#080E1B] object-contain"
              />
            ) : (
              <div className="mt-3 flex h-44 items-center justify-center rounded-2xl border border-[#24364D] bg-[#0D1628] text-xs text-[#A7B5C9]">
                Original image preview unavailable
              </div>
            )}
          </div>
        </div>

        {/* Medicines Table */}
        <div className="glass-card print-only-full rounded-3xl p-6">
          <h3 className="text-lg font-bold text-[#F1F5FA]">
            Extracted Medicine Details ({medicines.length})
          </h3>
          {medicines.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-[#24364D] bg-[#0D1628] p-6 text-center text-sm text-[#A7B5C9]">
              No medicine entries extracted yet.{" "}
              {record.extraction_status === "pending"
                ? "Click Retry Processing or review original image."
                : UNCLEAR_TEXT_FALLBACK}
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#24364D] bg-[#172840]/60 text-xs uppercase tracking-wider text-[#A7B5C9]">
                    <th className="rounded-tl-xl px-3 py-3 font-semibold">
                      Medicine Name
                    </th>
                    <th className="px-3 py-3 font-semibold">
                      Strength &amp; Form
                    </th>
                    <th className="px-3 py-3 font-semibold">
                      Dosage / Frequency / Timing
                    </th>
                    <th className="px-3 py-3 font-semibold">
                      Extraction Note
                    </th>
                    <th className="px-3 py-3 font-semibold">
                      User Verification
                    </th>
                    <th className="no-print rounded-tr-xl px-3 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#24364D]/70">
                  {medicines.map((med) => {
                    const isEditing = editingId === med.id;
                    const uncertain =
                      !med.user_verified ||
                      med.extraction_status === "unclear" ||
                      med.extraction_status === "unreadable" ||
                      med.extraction_status === "missing";
                    const displayName =
                      med.confirmed_medicine_name || med.extracted_name;

                    const isUnclear =
                      med.extraction_status === "unclear" ||
                      med.extraction_status === "unreadable";

                    return (
                      <tr
                        key={med.id}
                        className={
                          isUnclear
                            ? "bg-amber-950/15 hover:bg-amber-950/25"
                            : "hover:bg-[#172840]/45"
                        }
                      >
                        <td className="px-3 py-4 align-top">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={draft.confirmed_medicine_name ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    confirmed_medicine_name: e.target.value,
                                  }))
                                }
                                placeholder="Confirmed medicine name"
                                className="w-full rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1.5 text-xs font-semibold text-[#F1F5FA]"
                              />
                              <input
                                type="text"
                                value={draft.generic_name ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    generic_name: e.target.value,
                                  }))
                                }
                                placeholder="Generic ingredient"
                                className="w-full rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-xs text-[#A7B5C9]"
                              />
                            </div>
                          ) : (
                            <div>
                              <p className="font-bold text-[#F1F5FA]">
                                {displayName || (
                                  <span className="text-amber-300">
                                    {UNCLEAR_TEXT_FALLBACK}
                                  </span>
                                )}
                              </p>
                              {med.generic_name && (
                                <p className="mt-0.5 text-xs text-[#A7B5C9]">
                                  Generic: {med.generic_name}
                                </p>
                              )}
                              {med.medicine_id && (
                                <Link
                                  href={`/dashboard/medicines?selected=${med.medicine_id}`}
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#20BFD5] hover:underline"
                                >
                                  <Pill className="h-3 w-3" /> Compare catalog
                                </Link>
                              )}
                              {med.cheaper_generic_option && (
                                <div className="mt-2 rounded-lg border border-emerald-500/35 bg-emerald-950/30 px-2.5 py-2 text-[11px]">
                                  <p className="inline-flex items-center gap-1 font-bold text-emerald-300">
                                    <Tag className="h-3 w-3" />
                                    Cheaper option:{" "}
                                    {med.cheaper_generic_option.brand_name
                                      .replace(/\s*\(Reference Brand:[^)]*\)\s*/i, "")
                                      .replace(/\s*\(Generic\)\s*/i, "")
                                      .trim()}
                                  </p>
                                  <p className="mt-0.5 text-[#F1F5FA]/90">
                                    Same formula ({med.cheaper_generic_option.generic_name}) —{" "}
                                    {med.cheaper_generic_option.currency}{" "}
                                    {med.cheaper_generic_option.price < 1
                                      ? med.cheaper_generic_option.price.toFixed(3)
                                      : med.cheaper_generic_option.price.toFixed(2)}{" "}
                                    instead of{" "}
                                    {med.cheaper_generic_option.reference_currency}{" "}
                                    {med.cheaper_generic_option.reference_brand_price < 1
                                      ? med.cheaper_generic_option.reference_brand_price.toFixed(3)
                                      : med.cheaper_generic_option.reference_brand_price.toFixed(2)}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-4 align-top">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={draft.strength ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    strength: e.target.value,
                                  }))
                                }
                                placeholder="Strength (e.g. 500 mg)"
                                className="w-32 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1.5 text-xs text-[#F1F5FA]"
                              />
                              <input
                                type="text"
                                value={draft.dosage_form ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    dosage_form: e.target.value,
                                  }))
                                }
                                placeholder="Form (e.g. Tablet)"
                                className="w-32 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-xs text-[#A7B5C9]"
                              />
                            </div>
                          ) : (
                            <div className="text-xs">
                              <p className="font-semibold text-[#F1F5FA]">
                                {med.strength || "—"}
                              </p>
                              {med.dosage_form && (
                                <p className="mt-0.5 text-[#A7B5C9]">
                                  {med.dosage_form}
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-4 align-top">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={draft.instructions ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    instructions: e.target.value,
                                  }))
                                }
                                placeholder="Dosage instructions"
                                className="w-44 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-xs text-[#F1F5FA]"
                              />
                              <input
                                type="text"
                                value={draft.frequency ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    frequency: e.target.value,
                                  }))
                                }
                                placeholder="Frequency"
                                className="w-44 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-xs text-[#A7B5C9]"
                              />
                              <input
                                type="text"
                                value={draft.timing ?? ""}
                                onChange={(e) =>
                                  setDraft((d) => ({
                                    ...d,
                                    timing: e.target.value,
                                  }))
                                }
                                placeholder="Timing"
                                className="w-44 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-xs text-[#A7B5C9]"
                              />
                            </div>
                          ) : (
                            <div className="space-y-0.5 text-xs">
                              <p className="text-[#F1F5FA]">
                                {med.instructions || med.dosage || "—"}
                              </p>
                              {(med.frequency || med.timing) && (
                                <p className="text-[#A7B5C9]">
                                  {[
                                    med.frequency
                                      ? `Frequency: ${med.frequency}`
                                      : null,
                                    med.timing ? `Timing: ${med.timing}` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" • ")}
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="max-w-xs px-3 py-4 align-top text-xs text-[#A7B5C9]">
                          {med.evidence_or_note ||
                            (uncertain ? UNCLEAR_TEXT_FALLBACK : "Readable")}
                        </td>

                        <td className="px-3 py-4 align-top">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void toggleRowVerified(med)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition ${med.user_verified
                              ? "border border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                              : "border border-amber-500/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                              }`}
                          >
                            {med.user_verified ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Verified
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Mark Verified
                              </>
                            )}
                          </button>
                        </td>

                        <td className="no-print px-3 py-4 text-right align-top">
                          {isEditing ? (
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void saveMedicineEdit(med)}
                                aria-label="Save changes"
                                className="rounded-lg bg-emerald-500 p-1.5 text-[#080E1B] hover:bg-emerald-400"
                              >
                                <Save className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                aria-label="Cancel"
                                className="rounded-lg bg-[#172840] p-1.5 text-[#F1F5FA] hover:bg-[#24364D]"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEdit(med)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1.5 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
                            >
                              <Edit3 className="h-3.5 w-3.5 text-[#20BFD5]" />
                              Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Original Image Zoom Modal */}
      <Modal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        title="Original Prescription Image"
        subtitle="Compare extracted text directly against your uploaded image"
        maxWidthClass="max-w-3xl"
      >
        {record.signed_image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={record.signed_image_url}
            alt="Original prescription full view"
            className="max-h-[75vh] w-full rounded-2xl border border-[#24364D] bg-[#080E1B] object-contain"
          />
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Prescription?"
        subtitle="This permanently removes the prescription record and stored image."
      >
        <p className="text-sm text-[#A7B5C9]">
          Are you sure you want to delete{" "}
          <strong className="text-[#F1F5FA]">{record.title}</strong>?
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteOpen(false)}
            className="rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2 text-sm font-semibold text-[#F1F5FA]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
          >
            <Check className="h-4 w-4" />
            Delete Prescription
          </button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
