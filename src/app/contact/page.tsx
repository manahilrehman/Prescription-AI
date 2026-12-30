"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

const SUPPORT_EMAIL = "manahilrehman42200@gmail.com";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("General Support");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mailSubject = encodeURIComponent(`[Prescription AI] ${subject}`);
    const mailBody = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\n\n${message}`
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      <main className="medical-grid-bg flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3.5 py-1 text-xs font-semibold text-[#20BFD5]">
              <MessageSquare className="h-3.5 w-3.5" />
              Contact Us
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Get in Touch
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#A7B5C9]">
              Questions, feedback, pharmacy partnerships, or privacy requests?
              Send us a message below.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Direct Info */}
            <div className="glass-3d flex flex-col justify-between rounded-3xl p-6 md:col-span-5">
              <div className="space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#20BFD5]/15 text-[#20BFD5]">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#F1F5FA]">
                    Direct Email
                  </h2>
                  <p className="mt-1 break-all text-sm text-[#20BFD5]">
                    {SUPPORT_EMAIL}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#24364D] bg-[#0D1628] px-3 py-1.5 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#20BFD5]" />
                        Copy Email
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-[#24364D] bg-[#0D1628] p-3.5 text-xs text-[#A7B5C9]">
                <p className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#20BFD5]" />
                  <span>
                    Please do not email sensitive medical emergencies. Contact
                    your doctor or local emergency services immediately.
                  </span>
                </p>
              </div>
            </div>

            {/* Contact Form */}
            <form
              onSubmit={handleSubmit}
              className="glass-3d space-y-4 rounded-3xl p-6 md:col-span-7"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#A7B5C9]">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#A7B5C9]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A7B5C9]">
                  Topic
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                >
                  <option>General Support</option>
                  <option>Feedback &amp; Feature Request</option>
                  <option>Pharmacy / Clinic Partnership</option>
                  <option>Privacy / Data Request</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A7B5C9]">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you?"
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-3 text-sm font-bold text-[#080E1B] shadow-md transition hover:brightness-110"
              >
                <Send className="h-4 w-4" />
                Send via Email App
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
