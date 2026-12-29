"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pill,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";

export type SimpleLookupData =
  | {
      found: false;
      query: string;
      message: string;
    }
  | {
      found?: true;
      query: string;
      medicineName: string;
      genericFormula: string;
      usedFor: string;
      simpleAdvice: string;
      cheaperOptionNote: string;
      sameFormulaNames: string[];
      verifiedComparison: {
        reference: {
          name: string;
          priceLabel: string | null;
          unitLabel: string | null;
          source: string;
          strength: string;
          form: string;
        } | null;
        cheaper: {
          name: string;
          priceLabel: string;
          brandPriceLabel: string;
          unitLabel: string;
          percentLower: number | null;
          source: string;
          strength: string;
          form: string;
          effectiveDate: string;
        } | null;
      } | null;
    };

export function SimpleGenericCard({ data }: { data: SimpleLookupData }) {
  const [showTechnical, setShowTechnical] = useState(false);

  // Honest "I don't know" card when the medicine isn't recognized
  if (data.found === false) {
    return (
      <div className="glass-3d rounded-3xl border border-amber-500/35 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#F1F5FA]">
              {data.message ||
                "I don't have any idea about this medicine. Please consult your doctor or pharmacist."}
            </p>
            <p className="mt-1 text-xs text-[#A7B5C9]">
              Searched: <span className="text-[#F1F5FA]">{data.query}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const cheaper = data.verifiedComparison?.cheaper ?? null;
  const reference = data.verifiedComparison?.reference ?? null;

  return (
    <div className="glass-3d rounded-3xl p-5 sm:p-6">
      {/* Simple 3-step plain visual flow */}
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        {/* Step 1: Medicine Name */}
        <div className="rounded-2xl border border-[#24364D] bg-[#0D1628]/90 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#A7B5C9]">
            1. Medicine Name
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-[#F1F5FA]">
            {data.medicineName}
          </p>
          {cheaper ? (
            <p className="mt-1 text-xs font-medium text-amber-300">
              Brand price: {cheaper.brandPriceLabel}
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#A7B5C9]">Searched medicine</p>
          )}
        </div>

        <div className="flex items-center justify-center text-[#20BFD5]">
          <ArrowRight className="hidden h-5 w-5 md:block" />
          <ArrowDown className="h-5 w-5 md:hidden" />
        </div>

        {/* Step 2: Generic Formula */}
        <div className="rounded-2xl border border-[#20BFD5]/40 bg-gradient-to-br from-[#20BFD5]/14 to-[#0D1628] p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#20BFD5]">
            <Pill className="h-3.5 w-3.5" />
            2. Generic Formula
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-[#F1F5FA]">
            {data.genericFormula}
          </p>
          <p className="mt-1 text-xs text-[#A7B5C9]">
            Active ingredient inside
          </p>
        </div>

        <div className="flex items-center justify-center text-emerald-400">
          <ArrowRight className="hidden h-5 w-5 md:block" />
          <ArrowDown className="h-5 w-5 md:hidden" />
        </div>

        {/* Step 3: Cheaper Option */}
        <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/14 to-[#0D1628] p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <Tag className="h-3.5 w-3.5" />
            3. Cheaper Option
          </p>
          {cheaper ? (
            <>
              <p className="mt-1.5 text-base font-extrabold text-[#F1F5FA]">
                {cheaper.name}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {cheaper.priceLabel}
                {cheaper.percentLower ? ` (${cheaper.percentLower}% cheaper)` : ""}
              </p>
            </>
          ) : data.sameFormulaNames.length > 0 ? (
            <>
              <p className="mt-1.5 text-base font-extrabold text-[#F1F5FA]">
                {data.sameFormulaNames[0]}
              </p>
              <p className="mt-1 text-xs text-emerald-300">
                Same formula — ask pharmacist for best price
              </p>
            </>
          ) : (
            <>
              <p className="mt-1.5 text-sm font-bold text-[#F1F5FA]">
                Generic {data.genericFormula}
              </p>
              <p className="mt-1 text-xs text-[#A7B5C9]">
                Ask pharmacist for a lower-cost brand
              </p>
            </>
          )}
        </div>
      </div>

      {/* Plain-English purpose + other names */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-[#24364D] bg-[#080E1B]/70 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#20BFD5]">
            <Sparkles className="h-3.5 w-3.5" />
            What it is used for
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#F1F5FA]/95">
            {data.usedFor}
          </p>
        </div>

        <div className="rounded-2xl border border-[#24364D] bg-[#080E1B]/70 p-4">
          <p className="text-xs font-bold text-emerald-300">
            Other names with the same formula
          </p>
          {data.sameFormulaNames.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {data.sameFormulaNames.map((name) => (
                <span
                  key={name}
                  className="rounded-full border border-[#24364D] bg-[#121F33] px-3 py-1 text-xs font-semibold text-[#F1F5FA]"
                >
                  {name}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-[#A7B5C9]">
              {data.cheaperOptionNote}
            </p>
          )}
        </div>
      </div>

      {/* Footer note + optional technical details */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#24364D]/80 pt-3 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[#A7B5C9]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#20BFD5]" />
          {data.simpleAdvice}
        </span>

        {(cheaper || reference) && (
          <button
            type="button"
            onClick={() => setShowTechnical((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#24364D] bg-[#0D1628] px-2.5 py-1 text-[11px] font-semibold text-[#A7B5C9] transition hover:border-[#20BFD5]/50 hover:text-[#F1F5FA]"
          >
            {showTechnical ? "Hide details" : "Technical details"}
            {showTechnical ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {showTechnical && (cheaper || reference) && (
        <div className="mt-3 rounded-xl border border-[#24364D] bg-[#080E1B] p-3 text-[11px] text-[#A7B5C9]">
          {reference && (
            <p>
              Reference: <strong className="text-[#F1F5FA]">{reference.name}</strong>{" "}
              • {reference.strength} • {reference.form} • Source:{" "}
              {reference.source}
              {reference.unitLabel ? ` (${reference.unitLabel})` : ""}
            </p>
          )}
          {cheaper && (
            <p className="mt-1">
              Verified match:{" "}
              <strong className="text-emerald-300">{cheaper.name}</strong> •{" "}
              {cheaper.strength} • {cheaper.form} • {cheaper.priceLabel}{" "}
              {cheaper.unitLabel} vs {cheaper.brandPriceLabel} •{" "}
              {cheaper.source} ({cheaper.effectiveDate})
            </p>
          )}
        </div>
      )}
    </div>
  );
}
