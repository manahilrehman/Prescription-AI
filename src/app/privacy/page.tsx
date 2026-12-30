import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy | Prescription AI",
  description:
    "How Prescription AI collects, uses, protects, and deletes your account and prescription information.",
};

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you create an account, we store your name, email address, and optional profile details. When you upload a prescription image, we store the image securely in private encrypted storage along with the extracted medicine entries you review and save. Searches and chatbot messages made on the homepage are stored locally in your browser (scoped to your user account ID when signed in).",
  },
  {
    title: "2. How We Use Your Information",
    body: "We use your information solely to provide core app features: digitizing handwritten prescriptions, displaying simple generic formula comparisons, answering general medicine questions via our assistant, maintaining your personal history, and securing your account. We do not sell your personal prescription data.",
  },
  {
    title: "3. AI Processing & Third-Party Services",
    body: "Prescription images and chat queries are processed server-side using third-party AI APIs (Google Gemini and Groq) and official public medicine registries (openFDA and CMS NADAC). Database authentication and private image storage are powered by Supabase with strict Row Level Security (RLS) so each user can only access their own records.",
  },
  {
    title: "4. Cookies, Local Storage & Future Advertising",
    body: "We use essential authentication cookies to keep you signed in and browser localStorage to save your per-user sidebar search history. If advertising services (such as Google AdSense) are enabled on the site in the future, those partners may use standard cookies to serve relevant ads in accordance with their own privacy policies.",
  },
  {
    title: "5. Data Security & Your Control",
    body: "All prescription images are kept in private per-user storage folders protected by authenticated access policies. You can view, edit, download, or permanently delete any prescription from your dashboard at any time, and you can clear your local sidebar history with one click.",
  },
  {
    title: "6. Contact Regarding Privacy",
    body: "If you have questions about your privacy or want assistance deleting your account data, please visit our Contact page.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="medical-grid-bg flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          <div className="glass-3d rounded-3xl p-7 sm:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3 py-1 text-xs font-semibold text-[#20BFD5]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Legal &amp; Privacy
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-[#A7B5C9]">
              Last updated: December 30, 2026
            </p>

            <div className="mt-8 space-y-6">
              {SECTIONS.map((s) => (
                <section
                  key={s.title}
                  className="border-t border-[#24364D]/70 pt-5 first:border-t-0 first:pt-0"
                >
                  <h2 className="text-base font-bold text-[#F1F5FA]">
                    {s.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                    {s.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-[#24364D] pt-6 text-xs">
              <Link
                href="/terms"
                className="font-semibold text-[#20BFD5] hover:underline"
              >
                Terms &amp; Conditions →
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
