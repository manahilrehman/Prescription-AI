"use client";

import React from "react";
import Link from "next/link";
import { Activity, Mail, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="no-print border-t border-[#24364D] bg-[#0D1628] text-[#A7B5C9]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B]">
                <Activity className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-[#F1F5FA]">
                Prescription <span className="text-[#20BFD5]">AI</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#A7B5C9]">
              Doctor&apos;s Prescription Digitizer &amp; Assistant helps
              transform handwritten prescriptions into structured, readable
              digital medicine information with clinical safety reminders.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#F1F5FA]">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition hover:text-[#20BFD5]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/features" className="transition hover:text-[#20BFD5]">
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/how-it-works"
                  className="transition hover:text-[#20BFD5]"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition hover:text-[#20BFD5]">
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/generic-finder"
                  className="transition hover:text-[#20BFD5]"
                >
                  Generic Finder
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#F1F5FA]">
              Capabilities
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/about"
                  className="transition hover:text-[#20BFD5]"
                >
                  AI Prescription Reading
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/results"
                  className="transition hover:text-[#20BFD5]"
                >
                  Digital Medicine Table
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/medicines"
                  className="transition hover:text-[#20BFD5]"
                >
                  Medicine Information
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/history"
                  className="transition hover:text-[#20BFD5]"
                >
                  Prescription History
                </Link>
              </li>
              <li>
                <Link
                  href="/about#safety"
                  className="transition hover:text-[#20BFD5]"
                >
                  Unclear Text Detection
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#F1F5FA]">
              Contact &amp; Safety
            </h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#20BFD5]" />
                <span>support@prescriptionai.health</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#20BFD5]" />
                <span>
                  Always verify digitized medicines with your original
                  prescription and qualified healthcare provider.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#24364D] pt-6 text-xs text-[#A7B5C9] sm:flex-row">
          <p>© 2026 Prescription AI. Informational healthcare assistant.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/privacy" className="hover:text-[#20BFD5]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#20BFD5]">
              Terms
            </Link>
            <Link href="/disclaimer" className="hover:text-[#20BFD5]">
              Medical Disclaimer
            </Link>
            <Link href="/contact" className="hover:text-[#20BFD5]">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
