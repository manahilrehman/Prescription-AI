"use client";

/**
 * GENERIC MEDICINE & PRICE COMPARISON PAGE (/dashboard/medicines)
 * Displays medicines from your scanned prescriptions + live openFDA & CMS NADAC generic price comparison.
 */

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Database,
  Pill,
  Search,
  Tag,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Modal } from "@/components/ui/Modal";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { useApp } from "@/context/AppContext";
import {
  GENERIC_SUBSTITUTION_NOTICE,
  PRICE_UNAVAILABLE_MESSAGE,
} from "@/lib/constants/safety";
import type {
  MedicineAlternativeMatch,
  MedicineCatalogItem,
  Prescription,
  PrescriptionMedicine,
} from "@/types/prescription";

interface ExtractedMedicineEntry {
  prescriptionId: string;
  prescriptionTitle: string;
  createdAt: string;
  medicine: PrescriptionMedicine;
}

function formatUnitPrice(price: number): string {
  return price < 1 ? price.toFixed(3) : price.toFixed(2);
}

function cleanBrandLabel(name: string): string {
  return name
    .replace(/\s*\(Reference Brand:[^)]*\)\s*/i, "")
    .replace(/\s*\(Generic\)\s*/i, "")
    .trim();
}

function getLatestPrice(item: MedicineCatalogItem) {
  const prices = item.medicine_prices ?? [];
  if (prices.length === 0) return null;
  return [...prices].sort(
    (a, b) =>
      new Date(b.effective_date).getTime() -
      new Date(a.effective_date).getTime()
  )[0];
}

function matchBadge(matchType: MedicineAlternativeMatch["match_type"]) {
  switch (matchType) {
    case "exact_composition_match":
      return {
        label: "Same formula",
        cls: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
      };
    case "partial_match":
      return {
        label: "Similar ingredient",
        cls: "border-amber-500/35 bg-amber-500/15 text-amber-300",
      };
    case "not_equivalent":
      return {
        label: "Different",
        cls: "border-red-500/35 bg-red-500/15 text-red-300",
      };
    default:
      return {
        label: "Verify",
        cls: "border-[#24364D] bg-[#0D1628] text-[#A7B5C9]",
      };
  }
}

function MedicinesCatalogContent() {
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoadingAuth, profile } = useApp();

  const [query, setQuery] = useState("");
  const [dosageForm, setDosageForm] = useState("All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [medicines, setMedicines] = useState<MedicineCatalogItem[]>([]);
  const [myMedicines, setMyMedicines] = useState<ExtractedMedicineEntry[]>([]);

  const [altModalOpen, setAltModalOpen] = useState(false);
  const [altLoading, setAltLoading] = useState(false);
  const [altError, setAltError] = useState<string | null>(null);
  const [selectedMedicine, setSelectedMedicine] =
    useState<MedicineCatalogItem | null>(null);
  const [alternatives, setAlternatives] = useState<MedicineAlternativeMatch[]>(
    []
  );

  const fetchMedicines = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (dosageForm !== "All") params.set("dosage_form", dosageForm);
      if (verifiedOnly) params.set("verified_only", "true");

      const [catalogRes, rxRes] = await Promise.all([
        fetch(`/api/medicines/search?${params.toString()}`, {
          cache: "no-store",
        }),
        fetch("/api/prescriptions?pageSize=25", { cache: "no-store" }),
      ]);
      const json = await catalogRes.json();
      if (!catalogRes.ok) {
        setError(json.error || "Failed to load medicine catalog.");
        return;
      }
      setMedicines(json.medicines ?? []);

      if (rxRes.ok) {
        const rxJson = await rxRes.json();
        const rows = (rxJson.prescriptions ?? []) as Prescription[];
        const flattened: ExtractedMedicineEntry[] = [];
        for (const rx of rows) {
          for (const med of rx.prescription_medicines ?? []) {
            flattened.push({
              prescriptionId: rx.id,
              prescriptionTitle: rx.title,
              createdAt: rx.created_at,
              medicine: med,
            });
          }
        }
        setMyMedicines(flattened);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load medicine catalog."
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, query, dosageForm, verifiedOnly]);

  useEffect(() => {
    if (isLoadingAuth) return;
    const t = window.setTimeout(() => {
      void fetchMedicines();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isLoadingAuth, fetchMedicines]);

  const openAlternatives = useCallback(async (medicineId: string) => {
    setAltModalOpen(true);
    setAltLoading(true);
    setAltError(null);
    setAlternatives([]);
    try {
      const res = await fetch(`/api/medicines/${medicineId}/alternatives`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setAltError(json.error || "Failed to evaluate alternatives.");
        return;
      }
      setSelectedMedicine(json.source as MedicineCatalogItem);
      setAlternatives(json.alternatives ?? []);
    } catch (err) {
      setAltError(
        err instanceof Error ? err.message : "Failed to load alternatives."
      );
    } finally {
      setAltLoading(false);
    }
  }, []);

  const preselectedId = searchParams.get("selected");
  useEffect(() => {
    if (!preselectedId || !isAuthenticated) return;
    const t = window.setTimeout(() => {
      void openAlternatives(preselectedId);
    }, 0);
    return () => window.clearTimeout(t);
  }, [preselectedId, isAuthenticated, openAlternatives]);

  return (
    <DashboardShell
      title="Cheaper Generic Finder"
      subtitle="See the formula inside a medicine and find lower-cost options"
      actions={
        profile?.role === "admin" ? (
          <Link
            href="/admin/medicines"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#398BFF]/40 bg-[#398BFF]/15 px-3.5 py-2 text-xs font-semibold text-[#398BFF] hover:bg-[#398BFF]/25"
          >
            <Database className="h-3.5 w-3.5" />
            Manage Catalog
          </Link>
        ) : null
      }
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-950/20 px-4 py-3 text-xs text-[#F1F5FA]/90">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Confirm with your doctor or pharmacist before switching any medicine.
          </span>
        </div>

        {/* Search Controls */}
        <div className="glass-card rounded-3xl p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#A7B5C9]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type medicine name (e.g. Lyrica, Panadol, Amoxicillin)..."
                className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] py-2.5 pl-10 pr-4 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/60 outline-none focus:border-[#20BFD5]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by form"
                value={dosageForm}
                onChange={(e) => setDosageForm(e.target.value)}
                className="w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
              >
                <option value="All">All Forms</option>
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Syrup">Syrup</option>
                <option value="Suspension">Suspension</option>
                <option value="Injection">Injection</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-xs font-semibold text-[#F1F5FA] md:col-span-3">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-4 w-4 accent-[#20BFD5]"
              />
              Verified only
            </label>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        ) : (
          <>
            {(() => {
              const q = query.trim().toLowerCase();
              const filteredMine = myMedicines.filter(({ medicine }) => {
                const name = (
                  medicine.confirmed_medicine_name ||
                  medicine.extracted_name ||
                  ""
                ).toLowerCase();
                const generic = (medicine.generic_name || "").toLowerCase();
                const form = (medicine.dosage_form || "").toLowerCase();
                const matchesQuery =
                  !q || name.includes(q) || generic.includes(q);
                const matchesForm =
                  dosageForm === "All" ||
                  form.includes(dosageForm.toLowerCase());
                return matchesQuery && matchesForm;
              });

              if (filteredMine.length === 0) return null;

              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#F1F5FA]">
                      From Your Scanned Prescriptions ({filteredMine.length})
                    </h2>
                    <Link
                      href="/dashboard/history"
                      className="text-xs font-semibold text-[#20BFD5] hover:underline"
                    >
                      View Prescription History
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredMine.map(({ prescriptionId, prescriptionTitle, medicine }) => {
                      const medName =
                        medicine.confirmed_medicine_name ||
                        medicine.extracted_name ||
                        "Unreadable medicine name";
                      return (
                        <div
                          key={medicine.id}
                          className="glass-card flex flex-col justify-between rounded-3xl p-5 transition hover:border-[#20BFD5]/45 hover:bg-[#172840]"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-lg font-extrabold text-[#F1F5FA]">
                                  {medName}
                                </h3>
                                {medicine.generic_name && (
                                  <p className="text-xs font-semibold text-[#20BFD5]">
                                    Generic: {medicine.generic_name}
                                  </p>
                                )}
                              </div>
                              <span className="rounded-full border border-[#24364D] bg-[#0D1628] px-2.5 py-0.5 text-[11px] font-semibold text-[#A7B5C9]">
                                {medicine.user_verified ? "Verified" : "Scanned"}
                              </span>
                            </div>

                            <div className="mt-3 space-y-1.5 rounded-2xl border border-[#24364D] bg-[#0D1628] p-3.5 text-xs text-[#A7B5C9]">
                              {(medicine.strength || medicine.dosage_form) && (
                                <p>
                                  <strong className="text-[#F1F5FA]">
                                    Strength &amp; Form:
                                  </strong>{" "}
                                  {[medicine.strength, medicine.dosage_form]
                                    .filter(Boolean)
                                    .join(" • ")}
                                </p>
                              )}
                              {(medicine.instructions || medicine.dosage) && (
                                <p>
                                  <strong className="text-[#F1F5FA]">
                                    Dosage:
                                  </strong>{" "}
                                  {medicine.instructions || medicine.dosage}
                                </p>
                              )}
                              {(medicine.frequency || medicine.timing) && (
                                <p>
                                  <strong className="text-[#F1F5FA]">
                                    Timing:
                                  </strong>{" "}
                                  {[medicine.frequency, medicine.timing]
                                    .filter(Boolean)
                                    .join(" • ")}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#24364D] pt-3 text-xs">
                            <span className="truncate text-[#A7B5C9]">
                              Source: {prescriptionTitle}
                            </span>
                            <div className="flex shrink-0 items-center gap-2">
                              {medicine.medicine_id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void openAlternatives(medicine.medicine_id!)
                                  }
                                  className="rounded-lg border border-[#20BFD5]/40 bg-[#20BFD5]/10 px-2.5 py-1 font-semibold text-[#20BFD5] hover:bg-[#20BFD5]/20"
                                >
                                  Compare
                                </button>
                              )}
                              <Link
                                href={`/dashboard/results/${prescriptionId}`}
                                className="rounded-lg bg-[#172840] px-2.5 py-1 font-semibold text-[#F1F5FA] hover:text-[#20BFD5]"
                              >
                                View
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {medicines.length === 0 ? (
              <div className="glass-card rounded-3xl p-8 text-center">
                <Pill className="mx-auto h-10 w-10 text-[#24364D]" />
                <h3 className="mt-3 text-lg font-bold text-[#F1F5FA]">
                  Search Official Medicine &amp; Generic Pricing Records
                </h3>
                <p className="mx-auto mt-1.5 max-w-lg text-xs text-[#A7B5C9]">
                  {query || dosageForm !== "All" || verifiedOnly
                    ? "No medicines matched your search criteria. Try searching by generic ingredient (e.g., Pregabalin, Paracetamol, Amoxicillin, Ibuprofen)."
                    : "Type any medicine or generic name above to automatically fetch verified FDA & CMS NADAC medicine records and cheaper generic comparisons."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {medicines.map((item) => {
                  const latestPrice = getLatestPrice(item);
                  return (
                    <div
                      key={item.id}
                      className="glass-card flex flex-col justify-between rounded-3xl p-6 transition hover:border-[#20BFD5]/45 hover:bg-[#172840]"
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-lg font-extrabold text-[#F1F5FA]">
                              {cleanBrandLabel(item.brand_name)}
                            </h3>
                            <p className="text-xs font-semibold text-[#20BFD5]">
                              Formula: {item.generic_name}
                            </p>
                          </div>
                          <span className="rounded-full border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-[11px] font-semibold text-[#A7B5C9]">
                            {item.dosage_form}
                          </span>
                        </div>

                        <div className="mt-3 rounded-2xl border border-[#24364D] bg-[#0D1628]/70 p-3 text-xs">
                          {latestPrice ? (
                            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                              <Tag className="h-3.5 w-3.5" />
                              {latestPrice.currency}{" "}
                              {formatUnitPrice(Number(latestPrice.price))}
                            </span>
                          ) : (
                            <p className="text-[#A7B5C9]">
                              {PRICE_UNAVAILABLE_MESSAGE}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex justify-end border-t border-[#24364D] pt-3">
                        <button
                          type="button"
                          onClick={() => void openAlternatives(item.id)}
                          className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B] hover:brightness-110"
                        >
                          See Cheaper Option
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Alternatives & Price Comparison Modal */ }
  <Modal
    open={altModalOpen}
    onClose={() => setAltModalOpen(false)}
    title={
      selectedMedicine
        ? `Price & Generic Comparison: ${selectedMedicine.brand_name}`
        : "Price & Generic Comparison"
    }
    subtitle={
      selectedMedicine
        ? `${selectedMedicine.generic_name} • ${selectedMedicine.strength} • ${selectedMedicine.dosage_form}`
        : "Same formula, strength, and dosage form"
    }
    maxWidthClass="max-w-3xl"
  >
    {altLoading ? (
      <SkeletonCard lines={4} />
    ) : altError ? (
      <div className="rounded-xl border border-red-500/35 bg-red-950/35 p-4 text-sm text-red-200">
        {altError}
      </div>
    ) : alternatives.length === 0 ? (
      <div className="rounded-2xl border border-[#24364D] bg-[#0D1628] p-6 text-center text-sm text-[#A7B5C9]">
        No verified equivalents with pricing found for this strength and form.
      </div>
    ) : (
      (() => {
        const selectedPrice = selectedMedicine
          ? getLatestPrice(selectedMedicine)
          : null;
        const cheaperMatches = alternatives.filter(
          (a) =>
            a.match_type === "exact_composition_match" &&
            a.latest_verified_price !== null &&
            selectedPrice !== null &&
            Number(a.latest_verified_price.price) < Number(selectedPrice.price)
        );
        const bestCheaper = cheaperMatches[0] ?? null;

        return (
          <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-1">
            {selectedPrice && selectedMedicine && (
              <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[#24364D] bg-[#0D1628] p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#A7B5C9]">
                    1. Your Medicine
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#F1F5FA]">
                    {cleanBrandLabel(selectedMedicine.brand_name)}
                  </p>
                  <p className="text-[#A7B5C9]">
                    {selectedPrice.currency}{" "}
                    {formatUnitPrice(Number(selectedPrice.price))}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-[#20BFD5]">
                    2. Generic Formula
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#20BFD5]">
                    {selectedMedicine.generic_name}
                  </p>
                  <p className="text-[#A7B5C9]">Main ingredient</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-emerald-300">
                    3. Cheaper Option
                  </p>
                  {bestCheaper && bestCheaper.latest_verified_price ? (
                    <>
                      <p className="mt-1 text-sm font-bold text-emerald-300">
                        {cleanBrandLabel(bestCheaper.candidate.brand_name)}
                      </p>
                      <p className="font-semibold text-emerald-200">
                        {bestCheaper.latest_verified_price.currency}{" "}
                        {formatUnitPrice(
                          Number(bestCheaper.latest_verified_price.price)
                        )}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-xs font-semibold text-emerald-300">
                      Already lowest price
                    </p>
                  )}
                </div>
              </div>
            )}

            {alternatives.map((alt) => {
              const badge = matchBadge(alt.match_type);
              const altPrice = alt.latest_verified_price;
              const isStrictlyCheaper = Boolean(
                alt.match_type === "exact_composition_match" &&
                  altPrice &&
                  selectedPrice &&
                  Number(altPrice.price) < Number(selectedPrice.price)
              );

              return (
                <div
                  key={alt.candidate.id}
                  className="rounded-2xl border border-[#24364D] bg-[#0D1628] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#F1F5FA]">
                        {cleanBrandLabel(alt.candidate.brand_name)}
                      </p>
                      <p className="text-[#20BFD5]">
                        Formula: {alt.candidate.generic_name}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        isStrictlyCheaper
                          ? "border-emerald-500/45 bg-emerald-500/20 text-emerald-300"
                          : badge.cls
                      }`}
                    >
                      {isStrictlyCheaper ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Cheaper Option
                        </>
                      ) : (
                        badge.label
                      )}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between rounded-xl border border-[#24364D] bg-[#121F33] px-3 py-2">
                    {altPrice ? (
                      <span className="font-bold text-emerald-300">
                        {altPrice.currency}{" "}
                        {formatUnitPrice(Number(altPrice.price))}
                      </span>
                    ) : (
                      <span className="text-[#A7B5C9]">
                        {PRICE_UNAVAILABLE_MESSAGE}
                      </span>
                    )}
                    <span className="text-[11px] text-[#A7B5C9]">
                      {alt.candidate.dosage_form}
                    </span>
                  </div>
                </div>
              );
            })}
            <p className="pt-1 text-[11px] text-amber-300">
              {GENERIC_SUBSTITUTION_NOTICE}
            </p>
          </div>
        );
      })()
    )}
  </Modal>
    </DashboardShell >
  );
}

export default function GenericMedicinesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080E1B] p-8 text-center text-sm text-[#A7B5C9]">
          Loading medicine catalog...
        </div>
      }
    >
      <MedicinesCatalogContent />
    </Suspense>
  );
}
