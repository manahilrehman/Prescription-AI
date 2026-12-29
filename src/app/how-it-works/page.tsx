"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Pill,
  ScanLine,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

const STEPS = [
  {
    num: "01",
    title: "Upload or Search",
    desc: "Upload a prescription photo or type any medicine name on the home page.",
    icon: UploadCloud,
  },
  {
    num: "02",
    title: "AI Reads Clearly",
    desc: "Gemini extracts medicine names, dosage, and timing while flagging unclear text.",
    icon: ScanLine,
  },
  {
    num: "03",
    title: "See Generic & Price",
    desc: "View the generic formula and lower-cost alternatives in plain, simple language.",
    icon: Pill,
  },
  {
    num: "04",
    title: "Verify & Save",
    desc: "Double-check with your doctor or pharmacist and keep it saved in your history.",
    icon: CheckCircle2,
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="medical-grid-bg flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#398BFF]/35 bg-[#121F33] px-3.5 py-1 text-xs font-semibold text-[#398BFF]">
              <Sparkles className="h-3.5 w-3.5" />
              Simple Process
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              How It{" "}
              <span className="bg-gradient-to-r from-[#20BFD5] to-[#398BFF] bg-clip-text text-transparent">
                Works
              </span>
            </h1>
            <p className="mt-3 text-sm text-[#A7B5C9] sm:text-base">
              Four quick steps from a confusing prescription to clear medicine
              answers.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.div
                  key={s.num}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="glass-3d rounded-3xl p-6 transition hover:-translate-y-1 hover:border-[#20BFD5]/45"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-md">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-2xl font-black text-[#24364D]">
                      {s.num}
                    </span>
                  </div>
                  <h2 className="mt-5 text-base font-bold text-[#F1F5FA]">
                    {s.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                    {s.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-6 py-3 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/25 transition hover:brightness-110"
            >
              Scan a Prescription Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/generic-finder"
              className="inline-flex items-center gap-2 rounded-2xl border border-[#24364D] bg-[#121F33] px-6 py-3 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50"
            >
              Open Generic Finder
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
