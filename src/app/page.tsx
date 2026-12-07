"use client";

/**
 * MAIN HOMEPAGE (/)
 * Sections in this file:
 * 1. Hero Section (#hero) — Main title & 3D medical core preview
 * 2. Upload & Scan Section (#upload-scanner) -> uses PrescriptionUploadScanner.tsx
 * 3. Features / Services Section (#features)
 * 4. How It Works Section (#how-it-works)
 * 5. Patient Benefits & Medical Safety Notice
 */

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  History,
  Lock,
  Pill,
  ScanLine,
  ScanText,
  ShieldAlert,
  Sparkles,
  Table2,
  UploadCloud,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { SafetyBanner } from "@/components/ui/SafetyBanner";
import { PrescriptionUploadScanner } from "@/components/prescription/PrescriptionUploadScanner";

const HeroScene3D = dynamic(
  () => import("@/components/3d/HeroScene3D").then((m) => m.HeroScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[340px] w-full animate-pulse rounded-3xl border border-[#24364D] bg-[#121F33] sm:h-[400px] lg:h-[440px]" />
    ),
  }
);

const features = [
  {
    title: "AI Prescription Reading",
    description:
      "Upload handwritten prescription photos and let intelligent optical analysis extract medicine names, dosages, and schedules.",
    icon: ScanText,
    badge: "Vision Reading",
  },
  {
    title: "Digital Medicine Table",
    description:
      "Converts cluttered prescription notes into a clear, structured table with Medicine Name, Dosage, Timing, and Instructions.",
    icon: Table2,
    badge: "Structured Data",
  },
  {
    title: "Generic Medicine Information",
    description:
      "Displays verified generic options with comparable pricing when available in the verified medicine catalog.",
    icon: Pill,
    badge: "Informational",
  },
  {
    title: "Prescription History",
    description:
      "Search, filter, sort, and revisit previously digitized prescriptions anytime inside an organized patient archive.",
    icon: History,
    badge: "Instant Access",
  },
  {
    title: "Unclear Text Detection",
    description:
      "Flags unreadable or uncertain handwriting immediately so ambiguous entries are always verified by a professional.",
    icon: ShieldAlert,
    badge: "Safety Guard",
  },
  {
    title: "Secure User Access",
    description:
      "Dedicated user accounts, private encrypted image storage, and printable digital summaries built around patient privacy.",
    icon: Lock,
    badge: "Privacy First",
  },
];

const steps = [
  {
    step: "01",
    title: "Upload Prescription",
    description:
      "Drag and drop or browse a JPG, JPEG, or PNG photo of your handwritten medical prescription.",
    icon: UploadCloud,
  },
  {
    step: "02",
    title: "AI Reads Prescription",
    description:
      "Our scanning pipeline analyzes the document through transparent storage, extraction, and validation stages.",
    icon: Sparkles,
  },
  {
    step: "03",
    title: "Review Extracted Information",
    description:
      "Inspect dosage & timing details, edit unclear entries, and review verified generic information if available.",
    icon: FileCheck2,
  },
  {
    step: "04",
    title: "Save Digital Prescription",
    description:
      "Confirm and save verified records to your history or print and download a clean summary.",
    icon: CheckCircle2,
  },
];

const benefits = [
  {
    title: "Easy-to-understand digital prescriptions",
    detail:
      "Replaces rushed medical shorthand with clear daily timing instructions.",
    icon: FileCheck2,
  },
  {
    title: "Organized medicine information",
    detail:
      "Every drug, dosage, and note lives in one printable, searchable digital layout.",
    icon: Table2,
  },
  {
    title: "Faster access to prescription history",
    detail:
      "Retrieve past consultations in seconds with date filters and keyword search.",
    icon: Clock,
  },
  {
    title: "Unclear information warnings",
    detail:
      "Never guesses silently — uncertain lines trigger an immediate verification alert.",
    icon: AlertTriangle,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      {/* SECTION 1: HERO (Full Viewport) */}
      <section
        id="hero"
        className="medical-grid-bg relative flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center overflow-hidden py-8 sm:py-12"
      >
        <div className="pointer-events-none absolute -left-28 top-8 h-80 w-80 rounded-full bg-[#20BFD5]/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 bottom-0 h-96 w-96 rounded-full bg-[#398BFF]/15 blur-3xl" />

        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#20BFD5]/35 bg-[#121F33]/90 px-3.5 py-1.5 text-xs font-semibold text-[#20BFD5] shadow-sm backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Healthcare Digitization
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Your Prescription,{" "}
              <span className="bg-gradient-to-r from-[#20BFD5] to-[#398BFF] bg-clip-text text-transparent">
                Digitally Understood.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A7B5C9] sm:text-lg">
              Transform handwritten prescriptions into organized digital medicine
              information with AI-powered prescription reading.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href="#upload-scanner"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-6 py-3.5 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/25 transition hover:-translate-y-0.5 hover:brightness-110"
              >
                <ScanLine className="h-4 w-4" />
                Upload &amp; Scan Now
              </a>

              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#24364D] bg-[#121F33] px-6 py-3.5 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50 hover:bg-[#172840]"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-[#24364D] pt-5 sm:max-w-lg">
              <div className="rounded-2xl border border-[#24364D] bg-[#121F33]/85 p-3">
                <p className="text-base font-extrabold text-[#F1F5FA] sm:text-lg">
                  Gemini AI
                </p>
                <p className="text-xs text-[#A7B5C9]">Structured Scan</p>
              </div>
              <div className="rounded-2xl border border-[#24364D] bg-[#121F33]/85 p-3">
                <p className="text-base font-extrabold text-[#20BFD5] sm:text-lg">
                  Verified
                </p>
                <p className="text-xs text-[#A7B5C9]">Human Check</p>
              </div>
              <div className="rounded-2xl border border-[#24364D] bg-[#121F33]/85 p-3">
                <p className="text-base font-extrabold text-[#398BFF] sm:text-lg">
                  Private
                </p>
                <p className="text-xs text-[#A7B5C9]">Encrypted Storage</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="glass-elevated relative rounded-3xl p-2">
              <HeroScene3D />
              <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl border border-[#24364D] bg-[#0D1628]/85 px-4 py-2.5 text-xs backdrop-blur-md">
                <span className="font-semibold text-[#F1F5FA]">
                  Interactive 3D Prescription Model — Move pointer to inspect
                </span>
                <span className="rounded-full border border-[#20BFD5]/30 bg-[#20BFD5]/15 px-2.5 py-0.5 font-semibold text-[#20BFD5]">
                  Live 3D View
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: UPLOAD, SCAN & INLINE TIMING / CHEAPER GENERIC RESULTS (Full Viewport) */}
      <section
        id="upload-scanner"
        className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center border-t border-[#24364D] bg-[#0D1628] py-12"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
              <ScanLine className="h-3.5 w-3.5" />
              Upload &amp; Scan Prescription
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-4xl">
              Upload Your Prescription Image &amp; View Timing Details
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-[#A7B5C9] sm:text-base">
              Upload a prescription photo to scan it right here. Underneath, see
              how much and when to take each medicine—plus a cheaper verified
              generic option if one exists.
            </p>
          </div>

          <PrescriptionUploadScanner compact />
        </div>
      </section>

      {/* SECTION 3: FEATURES (Full Viewport) */}
      <section
        id="features"
        className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center border-t border-[#24364D] bg-[#080E1B] py-12"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#20BFD5]/30 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
              Core Capabilities
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-4xl">
              Built for Clarity, Speed &amp; Patient Safety
            </h2>
            <p className="mt-3 text-base text-[#A7B5C9]">
              Every module is designed to simplify prescription reading while
              highlighting uncertain handwriting for professional verification.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 [perspective:1200px]">
            {features.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  whileHover={{ y: -6, rotateX: 2, rotateY: -2 }}
                  className="glass-card group relative overflow-hidden rounded-3xl p-6 transition-all hover:border-[#20BFD5]/45 hover:bg-[#172840]"
                >
                  <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#20BFD5]/10 transition-transform duration-500 group-hover:scale-150" />
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#20BFD5]/30 bg-[#0D1628] text-[#20BFD5] shadow-md">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full border border-[#24364D] bg-[#080E1B] px-2.5 py-1 text-[11px] font-semibold text-[#A7B5C9]">
                      {feature.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#F1F5FA]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: HOW IT WORKS (Full Viewport) */}
      <section
        id="how-it-works"
        className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center border-y border-[#24364D] bg-[#0D1628] py-12"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#398BFF]/30 bg-[#398BFF]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#398BFF]">
              How It Works
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-4xl">
              Four Steps from Handwritten Paper to Digital Clarity
            </h2>
          </div>

          <div className="relative mt-12">
            <div className="pointer-events-none absolute left-10 right-10 top-12 hidden h-1 overflow-hidden rounded-full bg-[#121F33] lg:block">
              <motion.div
                initial={{ x: "-100%" }}
                whileInView={{ x: "0%" }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, ease: "easeOut" }}
                className="h-full w-full bg-gradient-to-r from-[#20BFD5] to-[#398BFF]"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, index) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.step}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    className="glass-card relative rounded-3xl p-6 transition hover:-translate-y-1 hover:border-[#20BFD5]/45 hover:bg-[#172840]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-md">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="font-mono text-2xl font-black text-[#24364D]">
                        {s.step}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#F1F5FA]">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                      {s.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: WHY CHOOSE PRESCRIPTION AI & SAFETY (Full Viewport) */}
      <section
        id="why-choose"
        className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center bg-[#080E1B] py-12"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="inline-block rounded-full border border-[#20BFD5]/30 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
                Why Choose Prescription AI?
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-4xl">
                Designed Around Real Patient Challenges
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#A7B5C9]">
                Handwritten prescriptions can lead to dosage confusion, missed
                timings, and overlooked generic information. Prescription AI
                organizes the details clearly while keeping safety verification
                front and center.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-3 text-sm font-bold text-[#080E1B] transition hover:brightness-110"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#121F33] px-5 py-3 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50"
                >
                  Learn More About Us
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {benefits.map((b, i) => {
                const Icon = b.icon;
                return (
                  <motion.div
                    key={b.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: i * 0.08 }}
                    className="glass-card rounded-3xl p-5 transition hover:border-[#20BFD5]/40"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#20BFD5]/15 text-[#20BFD5]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#F1F5FA]">
                      {b.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#A7B5C9]">{b.detail}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="mt-10">
            <SafetyBanner variant="notice" />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
