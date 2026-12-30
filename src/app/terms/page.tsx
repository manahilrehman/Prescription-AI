import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

export const metadata: Metadata = {
  title: "Terms & Conditions | Prescription AI",
  description: "Terms of use governing the Prescription AI web application.",
};

const TERMS = [
  {
    title: "1. Acceptance of Terms",
    body: "By accessing or using Prescription AI, you agree to be bound by these Terms & Conditions and our Privacy Policy and Medical Disclaimer. If you do not agree, please do not use the service.",
  },
  {
    title: "2. Informational Service Only",
    body: "Prescription AI helps digitize handwritten prescription images, explain general medicine uses, and display informational generic formula comparisons. It is NOT a licensed medical provider, pharmacy, or diagnostic tool, and does not replace professional medical advice.",
  },
  {
    title: "3. 85% Clarity Guard & Verification Responsibility",
    body: "AI optical extraction can make mistakes, especially with unclear handwriting. Any line below our 85% safe clarity standard is flagged for manual review rather than guessed. You are solely responsible for verifying every medicine name, dosage, timing, and potential generic switch with a qualified doctor or licensed pharmacist.",
  },
  {
    title: "4. Account Security & Proper Use",
    body: "You are responsible for maintaining the confidentiality of your account credentials. You agree not to upload unlawful content, abuse API endpoints, attempt to access another user's private data, or disrupt the platform.",
  },
  {
    title: "5. External Data Sources",
    body: "Generic pricing references shown in our catalog or live lookup may originate from public official registries (such as openFDA and CMS NADAC, reported in USD per unit) or admin-imported datasets. Actual retail prices and availability vary by country and pharmacy.",
  },
  {
    title: "6. Limitation of Liability",
    body: "Prescription AI is provided 'as is' without warranties of any kind. To the fullest extent permitted by law, we are not liable for any health decision, medication error, financial loss, or damages resulting from reliance on AI-generated outputs.",
  },
];

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="medical-grid-bg flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          <div className="glass-3d rounded-3xl p-7 sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#398BFF]/35 bg-[#121F33] px-3 py-1 text-xs font-semibold text-[#398BFF]">
              <FileText className="h-3.5 w-3.5" />
              Terms of Service
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Terms &amp; Conditions
            </h1>
            <p className="mt-2 text-xs text-[#A7B5C9]">
              Last updated: December 30, 2026
            </p>

            <div className="mt-8 space-y-6">
              {TERMS.map((t) => (
                <section
                  key={t.title}
                  className="border-t border-[#24364D]/70 pt-5 first:border-t-0 first:pt-0"
                >
                  <h2 className="text-base font-bold text-[#F1F5FA]">
                    {t.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                    {t.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-[#24364D] pt-6 text-xs">
              <Link
                href="/privacy"
                className="font-semibold text-[#20BFD5] hover:underline"
              >
                Privacy Policy →
              </Link>
              <Link
                href="/disclaimer"
                className="font-semibold text-[#20BFD5] hover:underline"
              >
                Medical Disclaimer →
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
