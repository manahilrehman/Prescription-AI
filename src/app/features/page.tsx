"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  History,
  Lock,
  Pill,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Table2,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

const FEATURES = [
  {
    title: "AI Prescription Reader",
    desc: "Upload handwritten prescription photos to get clear medicine names, dosage, and timing.",
    icon: ScanLine,
    badge: "Core",
    href: "/",
  },
  {
    title: "Simple Generic Finder",
    desc: "See the generic formula inside an expensive brand and discover lower-cost alternatives.",
    icon: Pill,
    badge: "Savings",
    href: "/generic-finder",
  },
  {
    title: "Health Assistant Chatbot",
    desc: "Ask in English, Urdu, or Roman Urdu from the floating bottom-right assistant.",
    icon: Bot,
    badge: "Live AI",
    href: "/",
  },
  {
    title: "Digital Medicine Table",
    desc: "Review, edit, print, or download your organized prescription summary anytime.",
    icon: Table2,
    badge: "Structured",
    href: "/dashboard/results",
  },
  {
    title: "Saved History Sidebar",
    desc: "Revisit previous searches, chats, and scanned prescriptions effortlessly.",
    icon: History,
    badge: "Organized",
    href: "/dashboard/history",
  },
  {
    title: "Unclear Text Alerts",
    desc: "Flags unreadable handwriting immediately instead of guessing medical details.",
    icon: ShieldAlert,
    badge: "Safety",
    href: "/about#safety",
  },
  {
    title: "Private User Accounts",
    desc: "Encrypted storage keeps your personal prescription images safe and private.",
    icon: Lock,
    badge: "Secure",
    href: "/login",
  },
];

export default function FeaturesPage() {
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3.5 py-1 text-xs font-semibold text-[#20BFD5]">
              <Sparkles className="h-3.5 w-3.5" />
              App Features
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Built for{" "}
              <span className="bg-gradient-to-r from-[#20BFD5] to-[#398BFF] bg-clip-text text-transparent">
                Clarity &amp; Safety
              </span>
            </h1>
            <p className="mt-3 text-sm text-[#A7B5C9] sm:text-base">
              Everything you need to read prescriptions, understand medicines,
              and find cheaper generics cleanly.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 [perspective:1200px]">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -5, rotateX: 2, rotateY: -2 }}
                  className="glass-3d flex flex-col justify-between rounded-3xl p-6 transition hover:border-[#20BFD5]/45"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#20BFD5]/30 bg-[#0D1628] text-[#20BFD5]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-[#24364D] bg-[#080E1B] px-2.5 py-0.5 text-[11px] font-semibold text-[#A7B5C9]">
                        {f.badge}
                      </span>
                    </div>
                    <h2 className="mt-4 text-base font-bold text-[#F1F5FA]">
                      {f.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A7B5C9]">
                      {f.desc}
                    </p>
                  </div>

                  <Link
                    href={f.href}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#20BFD5] hover:underline"
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
