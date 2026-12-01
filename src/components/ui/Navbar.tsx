"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  LayoutDashboard,
  Menu,
  Sparkles,
  X,
} from "lucide-react";
import { getUserInitials, useApp } from "@/context/AppContext";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Upload & Scan", href: "/#upload-scanner" },
  { label: "Features", href: "/#features" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "About", href: "/about" },
];

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, profile, authUser } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = getUserInitials(
    profile?.full_name || authUser?.email || "User"
  );

  return (
    <header className="no-print sticky top-0 z-40 w-full border-b border-[#24364D] bg-[#080E1B]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#172840] via-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition-transform duration-300 group-hover:scale-105">
            <Activity className="h-5 w-5 stroke-[2.4]" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080E1B] bg-[#20BFD5]" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-[#F1F5FA]">
              Prescription <span className="text-[#20BFD5]">AI</span>
            </span>
            <p className="hidden text-[10px] font-medium uppercase tracking-widest text-[#A7B5C9] sm:block">
              Digitizer &amp; Assistant
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : !link.href.includes("#") && pathname.startsWith(link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "border border-[#24364D] bg-[#172840] text-[#20BFD5]"
                    : "text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#121F33] px-4 py-2 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50 hover:bg-[#172840]"
            >
              <LayoutDashboard className="h-4 w-4 text-[#20BFD5]" />
              Dashboard ({initials})
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#A7B5C9] transition hover:bg-[#121F33] hover:text-[#F1F5FA]"
            >
              Login
            </Link>
          )}
          <Link
            href={isAuthenticated ? "/dashboard/upload" : "/register"}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2.5 text-sm font-semibold text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" />
            Get Started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#24364D] bg-[#121F33] text-[#F1F5FA] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-[#24364D] bg-[#0D1628]/95 backdrop-blur-xl lg:hidden"
          >
            <div className="flex flex-col gap-1.5 px-4 py-4">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#F1F5FA] hover:bg-[#121F33]"
                >
                  {link.label}
                </Link>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#24364D] pt-3">
                <Link
                  href={isAuthenticated ? "/dashboard" : "/login"}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#24364D] bg-[#121F33] px-4 py-2.5 text-center text-sm font-semibold text-[#F1F5FA]"
                >
                  {isAuthenticated ? "Dashboard" : "Login"}
                </Link>
                <Link
                  href={isAuthenticated ? "/dashboard/upload" : "/register"}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2.5 text-center text-sm font-semibold text-[#080E1B]"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
