"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  History,
  Pill,
  ScanLine,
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
      <div className="h-56 w-full animate-pulse rounded-3xl border border-[#24364D] bg-[#121F33]" />
    ),
  }
);

const features = [
  {
    title: "Prescription Reader",
    desc: "Upload a photo and see clear medicine names and timing.",
    icon: ScanLine,
  },
  {
    title: "Simple Generic Finder",
    desc: "Shows the generic formula and lower-cost alternatives.",
    icon: Pill,
  },
  {
    title: "AI Health Chatbot",
    desc: "Ask in English, Urdu, or Roman Urdu anytime.",
    icon: Bot,
  },
  {
    title: "Clean Digital Table",
    desc: "Save, edit, download, or print medicine details.",
    icon: Table2,
  },
  {
    title: "Search History",
    desc: "Past searches and prescriptions stay organized.",
    icon: History,
  },
  {
    title: "Safety First",
    desc: "Unclear writing is flagged instead of guessed.",
    icon: ShieldCheck,
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="flex-1">
        {/* Screen 1: About Hero */}
        <section className="medical-grid-bg flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center border-b border-[#24364D] py-12">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3 py-1 text-xs font-semibold text-[#20BFD5]">
                <Sparkles className="h-3.5 w-3.5" />
                About Prescription AI
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
                Simple. Clear. Easy for Everyone.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A7B5C9] sm:text-base">
                We turn confusing prescriptions and expensive medicine names
                into plain, easy-to-read information.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B] transition hover:brightness-110"
                >
                  Start Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/generic-finder"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#121F33] px-5 py-2.5 text-sm font-semibold text-[#F1F5FA] hover:border-[#20BFD5]/50"
                >
                  Generic Finder
                </Link>
              </div>
            </motion.div>

            <div className="glass-3d rounded-3xl p-4 lg:col-span-5">
              <DashboardMini3D />
            </div>
          </div>
        </section>

        {/* Screen 2: Features */}
        <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center border-b border-[#24364D] bg-[#0D1628] py-12">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold text-[#F1F5FA] sm:text-3xl">
              Features
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.div
                    key={f.title}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.04 }}
                    className="glass-3d rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-[#20BFD5]/45"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#20BFD5]/15 text-[#20BFD5]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-[#F1F5FA]">
                      {f.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A7B5C9]">
                      {f.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Screen 3: Safety */}
        <section
          id="safety"
          className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center bg-[#080E1B] py-12"
        >
          <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
            <SafetyBanner variant="notice" />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
