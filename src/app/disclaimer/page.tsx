import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

export const metadata: Metadata = {
  title: "Medical Disclaimer | Prescription AI",
  description:
    "Important medical safety disclaimer for Prescription AI users.",
};

export default function MedicalDisclaimerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="medical-grid-bg flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          <div className="glass-3d rounded-3xl p-7 sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-950/35 px-3 py-1 text-xs font-semibold text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Important Notice
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Medical Disclaimer
            </h1>

            <div className="mt-6 rounded-2xl border border-amber-500/35 bg-amber-950/25 p-5 text-sm leading-relaxed text-[#F1F5FA]">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <p>
                  <strong>Prescription AI is for informational purposes only.</strong>{" "}
                  It does not provide medical advice, diagnosis, or treatment,
                  and must never replace a qualified doctor or licensed
                  pharmacist.
                </p>
              </div>
            </div>

            <div className="mt-8 space-y-5 text-sm leading-relaxed text-[#A7B5C9]">
              <section>
                <h2 className="text-base font-bold text-[#F1F5FA]">
                  1. Handwritten Prescription Reading &amp; 85% Safety Guard
                </h2>
                <p className="mt-1.5">
                  Handwritten notes can be hard to read. When clarity is below
                  our 85% safety threshold, entries are flagged as unclear and
                  must never be guessed or relied upon. Always compare extracted
                  results against your original physical prescription.
                </p>
              </section>

              <section>
                <h2 className="text-base font-bold text-[#F1F5FA]">
                  2. Generic Formula &amp; Cheaper Options
                </h2>
                <p className="mt-1.5">
                  Generic comparisons help you ask informed questions at the
                  pharmacy. Do not stop, alter, or substitute any prescribed
                  medicine without explicit confirmation from your doctor or
                  pharmacist.
                </p>
              </section>

              <section>
                <h2 className="text-base font-bold text-[#F1F5FA]">
                  3. Medical Emergencies
                </h2>
                <p className="mt-1.5">
                  If you think you may be experiencing a medical emergency,
                  severe allergic reaction, or overdose, contact your local
                  emergency services or go to the nearest hospital immediately.
                </p>
              </section>
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-[#24364D] pt-6 text-xs">
              <Link
                href="/privacy"
                className="font-semibold text-[#20BFD5] hover:underline"
              >
                Privacy Policy →
              </Link>
              <Link
                href="/terms"
                className="font-semibold text-[#20BFD5] hover:underline"
              >
                Terms &amp; Conditions →
              </Link>
              <Link
                href="/contact"
                className="font-semibold text-[#20BFD5] hover:underline"
              >
                Contact Us →
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
