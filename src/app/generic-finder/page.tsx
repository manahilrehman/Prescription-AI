"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Loader2,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import {
  SimpleGenericCard,
  type SimpleLookupData,
} from "@/components/medicines/SimpleGenericCard";
import { saveWorkspaceHistoryItem } from "@/lib/history/localHistory";
import { useApp } from "@/context/AppContext";

const POPULAR_MEDICINES = [
  "Lyrica",
  "Panadol",
  "Augmentin",
  "Risek",
  "Brufen",
  "Glucophage",
];

export default function GenericFinderPage() {
  const { authUser } = useApp();
  const userId = authUser?.id ?? null;
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimpleLookupData | null>(null);

  const runSearch = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;
    setQuery(text);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/medicines/simple-lookup?q=${encodeURIComponent(text)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not find this medicine right now.");
        setResult(null);
        return;
      }
      const data = json as SimpleLookupData;
      setResult(data);
      saveWorkspaceHistoryItem(
        {
          kind: "generic",
          title:
            data.found === false
              ? `${text} (not found)`
              : `${data.medicineName} → ${data.genericFormula}`,
          query: text,
          summary: data.found === false ? data.message : data.usedFor,
          payload: data,
        },
        userId
      );
    } catch {
      setError("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="medical-grid-bg flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3.5 py-1 text-xs font-semibold text-[#20BFD5]">
              <Pill className="h-3.5 w-3.5" />
              Generic Formula Finder
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Find the{" "}
              <span className="bg-gradient-to-r from-[#20BFD5] to-[#398BFF] bg-clip-text text-transparent">
                Cheaper Generic
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#A7B5C9] sm:text-base">
              Enter an expensive brand medicine to see its generic formula and
              lower-cost options in three simple steps.
            </p>
          </motion.div>

          <div className="glass-3d rounded-3xl p-5 sm:p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch(query);
              }}
              className="flex items-center gap-2 rounded-2xl border border-[#20BFD5]/40 bg-[#080E1B] p-2 focus-within:border-[#20BFD5]"
            >
              <Search className="ml-2.5 h-5 w-5 shrink-0 text-[#20BFD5]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type medicine name (e.g. Lyrica, Panadol, Augmentin)..."
                className="flex-1 bg-transparent py-2 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/55 outline-none sm:text-base"
              />
              <button
                type="submit"
                disabled={!query.trim() || loading}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-xs font-bold text-[#080E1B] shadow-md transition hover:brightness-110 disabled:opacity-45 sm:text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    Search
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A7B5C9]">
                <Sparkles className="h-3.5 w-3.5 text-[#20BFD5]" />
                Popular:
              </span>
              {POPULAR_MEDICINES.map((med) => (
                <button
                  key={med}
                  type="button"
                  onClick={() => void runSearch(med)}
                  className="rounded-full border border-[#24364D] bg-[#0D1628] px-3.5 py-1 text-xs font-medium text-[#A7B5C9] transition hover:border-[#20BFD5]/55 hover:text-[#F1F5FA]"
                >
                  {med}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-2xl border border-red-500/35 bg-red-950/35 px-4 py-3 text-center text-sm text-red-200">
              {error}
            </div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <SimpleGenericCard data={result} />
            </motion.div>
          )}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[#A7B5C9]">
            <ShieldCheck className="h-4 w-4 text-[#20BFD5]" />
            Always confirm with your doctor or pharmacist before switching any
            medicine.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
