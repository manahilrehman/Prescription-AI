"use client";

/**
 * ABOUT PAGE (/about)
 * Sections: Hero, Our Mission, The Problem We Address, Our Solution, Key Features, Medical Safety & CTA
 */

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  History,
  Lock,
  Pill,
  ScanText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { SafetyBanner } from "@/components/ui/SafetyBanner";

const DashboardMini3D = dynamic(
  () =>
    import("@/components/3d/DashboardMini3D").then((m) => m.DashboardMini3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 w-full animate-pulse rounded-3xl border border-[#24364D] bg-[#121F33]" />
    ),
  }
);

const problems = [
  {
    title: "Handwritten Prescriptions Are Hard to Read",
    detail:
      "Fast-paced clinical notes and cursive medical abbreviations frequently leave patients unsure about exact drug names and quantities.",
  },
  {
    title: "Confusion Around Dosage & Timing",
    detail:
      "Misinterpreting morning, evening, or meal-related timing increases the risk of missed doses or improper medication use.",
  },
  {
    title: "Limited Clarity on Medicine Information",
    detail:
      "Patients often lack clear, accessible breakdowns of active ingredients and standard reference options to discuss with a pharmacist.",
  },
];

const keyFeatures = [
  {
    title: "AI Prescription Reading",
    desc: "Intelligent optical reading extracts medicine names, strengths, and instructions from prescription photos.",
    icon: ScanText,
  },
  {
    title: "Digital Prescription Management",
    desc: "Clean, editable tables let you review, organize, download, and print your prescription summaries.",
    icon: Table2,
  },
  {
    title: "Medicine Information",
    desc: "View active ingredients alongside informational generic medicine comparisons in one clear view.",
    icon: Pill,
  },
  {
    title: "Prescription History",
    desc: "Search, filter by date, and access past prescriptions whenever you need them for follow-up care.",
    icon: History,
  },
  {
    title: "Unclear Text Detection",
    desc: "Automatically highlights uncertain lines and low-clarity text so nothing ambiguous goes unnoticed.",
    icon: ShieldAlert,
  },
  {
    title: "Secure User Accounts",
    desc: "Personal healthcare workspace with configurable privacy settings and verification alerts.",
    icon: Lock,
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      {/* HERO */}
      <section className="medical-grid-bg relative flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center overflow-hidden border-b border-[#24364D] py-12">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#20BFD5]/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#398BFF]/15 blur-3xl" />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3.5 py-1.5 text-xs font-bold text-[#20BFD5]">
              <Sparkles className="h-3.5 w-3.5" />
              About Prescription AI
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-5xl">
              Making Prescription Understanding Simpler
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#A7B5C9] sm:text-lg">
              Prescription AI helps transform handwritten medical prescriptions
              into organized digital information, making medicine details easier
              to review and understand.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-6 py-3 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition hover:brightness-110"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          <div className="glass-elevated rounded-3xl p-4 lg:col-span-5">
            <DashboardMini3D />
            <div className="mt-3 flex items-center justify-between px-2 text-xs text-[#A7B5C9]">
              <span className="font-semibold text-[#F1F5FA]">
                Clarity-First Healthcare Design
              </span>
              <span className="inline-flex items-center gap-1 text-[#20BFD5]">
                <ShieldCheck className="h-3.5 w-3.5" /> Safety Verified Flow
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 1. OUR MISSION & 2. THE PROBLEM WE ADDRESS */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center bg-[#0D1628] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* 1. Our Mission */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass-elevated flex flex-col justify-between rounded-3xl p-8 lg:col-span-5"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#20BFD5]/15 text-[#20BFD5]">
                  <Compass className="h-6 w-6" />
                </div>
                <span className="mt-5 inline-block text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
                  01 • Our Mission
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-[#F1F5FA] sm:text-3xl">
                  Clearer Medication Information for Every Patient
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#A7B5C9] sm:text-base">
                  Our mission is to make prescription information easier to
                  understand, organize, and keep accessible. By bridging the gap
                  between handwritten paper notes and clean digital schedules, we
                  empower patients and caregivers to review their prescribed
                  treatments with greater confidence while encouraging safe
                  verification with healthcare professionals.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-2 border-t border-[#24364D] pt-4 text-xs font-semibold text-[#20BFD5]">
                <CheckCircle2 className="h-4 w-4" />
                Built for clarity, readability, and patient safety
              </div>
            </motion.div>

            {/* 2. The Problem We Address */}
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-wider text-[#398BFF]">
                02 • The Problem We Address
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#F1F5FA] sm:text-3xl">
                Why Handwritten Prescriptions Create Everyday Challenges
              </h2>
              <div className="mt-6 space-y-4">
                {problems.map((p, idx) => (
                  <motion.div
                    key={p.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.07 }}
                    className="glass-card rounded-2xl border-l-4 border-l-[#20BFD5] p-5"
                  >
                    <h3 className="text-base font-bold text-[#F1F5FA]">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A7B5C9]">
                      {p.detail}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OUR SOLUTION */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center border-y border-[#24364D] bg-[#080E1B] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
              03 • Our Solution
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
              From Handwritten Notes to Organized Digital Care
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#A7B5C9]">
              Prescription AI combines intelligent prescription reading,
              structured medicine tables, and searchable prescription history in
              one unified platform.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="glass-card rounded-3xl p-6">
              <span className="font-mono text-xs font-bold text-[#20BFD5]">
                STEP 01
              </span>
              <h3 className="mt-2 text-lg font-bold text-[#F1F5FA]">
                AI-Powered Prescription Reading
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                Upload a photo of a handwritten prescription to extract medicine
                names, dosages, timings, and special instructions cleanly.
              </p>
            </div>
            <div className="glass-card rounded-3xl p-6">
              <span className="font-mono text-xs font-bold text-[#20BFD5]">
                STEP 02
              </span>
              <h3 className="mt-2 text-lg font-bold text-[#F1F5FA]">
                Organized Medicine Details
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                Review structured tables with editable fields, clarity flags for
                uncertain handwriting, and informational generic comparisons.
              </p>
            </div>
            <div className="glass-card rounded-3xl p-6">
              <span className="font-mono text-xs font-bold text-[#20BFD5]">
                STEP 03
              </span>
              <h3 className="mt-2 text-lg font-bold text-[#F1F5FA]">
                Accessible Prescription History
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                Keep digitized records organized in a searchable archive so you
                can revisit, download, or print summaries anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. OUR KEY FEATURES */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center bg-[#0D1628] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#398BFF]">
              04 • Our Key Features
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
              Everything You Need to Review Prescriptions Safely
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {keyFeatures.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -5 }}
                  className="glass-card rounded-3xl p-6 transition hover:border-[#20BFD5]/45 hover:bg-[#172840]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#20BFD5]/15 text-[#20BFD5]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#F1F5FA]">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                    {f.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. MEDICAL SAFETY */}
      <section id="safety" className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center border-t border-[#24364D] bg-[#080E1B] py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="glass-card rounded-3xl p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  05 • Medical Safety
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#F1F5FA]">
                  Human Verification Comes First
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A7B5C9] sm:text-base">
                  Prescription AI is an informational assistant designed to help
                  organize handwritten prescription notes. All extracted
                  medicine names, dosages, and timings must be carefully
                  verified against the original physical prescription. Whenever
                  any entry is flagged as unclear or uncertain, always consult a
                  qualified doctor or licensed pharmacist before taking or
                  substituting any medication.
                </p>
              </div>
            </div>
            <div className="mt-6">
              <SafetyBanner variant="notice" />
            </div>
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION */}
      <section className="border-t border-[#24364D] bg-gradient-to-r from-[#0D1628] via-[#121F33] to-[#172840] py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
            Experience Smarter Prescription Management
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#A7B5C9] sm:text-base">
            Upload your prescription to see structured medicine tables, clarity
            checks, and organized digital records in seconds.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-7 py-3.5 text-sm font-bold text-[#080E1B] shadow-xl shadow-[#20BFD5]/25 transition hover:brightness-110"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-2xl border border-[#24364D] bg-[#121F33] px-7 py-3.5 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
