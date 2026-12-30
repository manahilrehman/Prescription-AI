"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileText,
  History,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Plus,
  ScanLine,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useApp, getUserInitials } from "@/context/AppContext";
import { PrescriptionUploadScanner } from "@/components/prescription/PrescriptionUploadScanner";
import {
  SimpleGenericCard,
  type SimpleLookupData,
} from "@/components/medicines/SimpleGenericCard";
import {
  clearWorkspaceHistory,
  deleteWorkspaceHistoryItem,
  loadWorkspaceHistory,
  saveWorkspaceHistoryItem,
  subscribeWorkspaceHistory,
  type HistoryEntryKind,
  type WorkspaceHistoryItem,
} from "@/lib/history/localHistory";
import type { Prescription } from "@/types/prescription";

const HeroScene3D = dynamic(
  () => import("@/components/3d/HeroScene3D").then((m) => m.HeroScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[160px] w-full animate-pulse rounded-2xl border border-[#24364D] bg-[#121F33]" />
    ),
  }
);

const SECTION_LINKS = [
  { id: "home", label: "Home" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How It Works" },
  { id: "safety", label: "85% Safety" },
  { id: "about", label: "About" },
];

const QUICK_MEDICINES = ["Lyrica", "Panadol", "Augmentin", "Risek"];

const FEATURES = [
  {
    title: "AI Prescription Reading",
    desc: "Upload a photo and get clear medicine names, dosage, and timing.",
    icon: ScanLine,
    badge: "Core",
  },
  {
    title: "Simple Generic Finder",
    desc: "See the generic formula inside a brand medicine and cheaper options.",
    icon: Pill,
    badge: "Savings",
  },
  {
    title: "AI Health Chatbot",
    desc: "Ask in simple English (or Urdu if requested) from the bottom-right button.",
    icon: Bot,
    badge: "Live AI",
  },
  {
    title: "Digital Medicine Table",
    desc: "Review, edit, download, or print organized prescription summaries.",
    icon: Table2,
    badge: "Structured",
  },
  {
    title: "Saved History Sidebar",
    desc: "Past searches, chats, and scanned prescriptions stay on the left.",
    icon: History,
    badge: "Organized",
  },
  {
    title: "85% Clarity Safety Guard",
    desc: "Never guesses unclear text — flags uncertain entries for verification.",
    icon: ShieldAlert,
    badge: "Safety",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Search or Upload",
    desc: "Type any medicine name or upload your prescription photo on the first screen.",
    icon: UploadCloud,
  },
  {
    num: "02",
    title: "AI & 85% Check",
    desc: "Extracts medicine details and blocks guessing if handwriting is below 85% clarity.",
    icon: ScanLine,
  },
  {
    num: "03",
    title: "Generic & Cheaper Option",
    desc: "Shows the exact formula and lower-cost alternatives in plain, easy language.",
    icon: Pill,
  },
  {
    num: "04",
    title: "Verify & Save",
    desc: "Confirm with your doctor or pharmacist and keep it saved in your history.",
    icon: CheckCircle2,
  },
];

const SAFETY_POINTS = [
  {
    title: "No Guessing Below 85% Clarity",
    desc: "Unclear, smudged, or unreadable handwriting is never auto-prescribed — it triggers a clear verification alert.",
    icon: ShieldAlert,
  },
  {
    title: "Exact Generic Formula Match",
    desc: "Cheaper options are only matched when the active ingredient, form, and price records genuinely align.",
    icon: Pill,
  },
  {
    title: "Human Verification First",
    desc: "Every scanned prescription reminds users to verify medicine names, dosage, and timing with a professional.",
    icon: AlertTriangle,
  },
  {
    title: "Private Encrypted Storage",
    desc: "Your prescription photos and saved records stay strictly private to your personal account.",
    icon: Lock,
  },
];

function kindIcon(kind: HistoryEntryKind) {
  switch (kind) {
    case "generic":
      return Pill;
    case "chat":
      return Bot;
    case "scan":
      return ScanLine;
    default:
      return MessageSquare;
  }
}

export function HomeWorkspace() {
  const { isAuthenticated, profile, authUser, signOut } = useApp();
  const userId = authUser?.id ?? null;

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  const [history, setHistory] = useState<WorkspaceHistoryItem[]>([]);
  const [recentScans, setRecentScans] = useState<Prescription[]>([]);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [genericResult, setGenericResult] = useState<SimpleLookupData | null>(
    null
  );
  const [selectedChatHistory, setSelectedChatHistory] = useState<{
    question: string;
    answer: string;
  } | null>(null);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setHistory(loadWorkspaceHistory(userId));
    sync();
    return subscribeWorkspaceHistory(sync);
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetch("/api/prescriptions?pageSize=5", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.prescriptions) {
          setRecentScans(json.prescriptions as Prescription[]);
        }
      })
      .catch(() => {
        // Silent fail on sidebar preview
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    const ids = SECTION_LINKS.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -45% 0px", threshold: [0.15, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const visibleRecentScans = isAuthenticated ? recentScans : [];

  const handleNewSearch = useCallback(() => {
    setQuery("");
    setError(null);
    setGenericResult(null);
    setSelectedChatHistory(null);
    setActiveHistoryId(null);
    setMobileDrawerOpen(false);
    const el = document.getElementById("home");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const runGenericLookup = useCallback(
    async (rawInput: string) => {
      const text = rawInput.trim();
      if (!text || loading) return;

      setQuery(text);
      setError(null);
      setLoading(true);
      setSelectedChatHistory(null);
      setActiveHistoryId(null);

      try {
        const res = await fetch(
          `/api/medicines/simple-lookup?q=${encodeURIComponent(text)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Could not find this medicine right now.");
          setGenericResult(null);
          return;
        }
        const data = json as SimpleLookupData;
        setGenericResult(data);
        const updated = saveWorkspaceHistoryItem(
          {
            kind: "generic",
            title:
              data.found === false
                ? `${text} (not found)`
                : `${data.medicineName} → ${data.genericFormula}`,
            query: text,
            summary: data.found === false ? data.message : data.usedFor,
            payload: data,
          },
          userId
        );
        setHistory(updated);
        setActiveHistoryId(updated[0]?.id ?? null);
      } catch {
        setError("Connection error. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [loading, userId]
  );

  const openHistoryItem = (item: WorkspaceHistoryItem) => {
    setError(null);
    setActiveHistoryId(item.id);
    setQuery(item.query);
    setMobileDrawerOpen(false);
    const el = document.getElementById("home");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });

    if (item.kind === "generic" && item.payload) {
      setGenericResult(item.payload as SimpleLookupData);
      setSelectedChatHistory(null);
    } else if (item.kind === "generic") {
      void runGenericLookup(item.query);
    } else {
      setGenericResult(null);
      setSelectedChatHistory({ question: item.query, answer: item.summary });
    }
  };

  const handleDeleteHistory = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = deleteWorkspaceHistoryItem(id, userId);
    setHistory(updated);
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
    }
  };

  const handleClearHistory = () => {
    clearWorkspaceHistory(userId);
    setHistory([]);
    setActiveHistoryId(null);
  };

  const handleSignOut = async () => {
    await signOut();
    setGenericResult(null);
    setSelectedChatHistory(null);
    setActiveHistoryId(null);
    setRecentScans([]);
    setMobileDrawerOpen(false);
  };

  const initials = getUserInitials(
    profile?.full_name || authUser?.email || "User"
  );

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0B1220] text-[#F1F5FA]">
      <div className="border-b border-[#24364D]/80 p-3.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => scrollToSection("home")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-md shadow-[#20BFD5]/25">
              <Activity className="h-4.5 w-4.5 stroke-[2.4]" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-[#F1F5FA]">
                Prescription <span className="text-[#20BFD5]">AI</span>
              </span>
              <p className="text-[10px] text-[#A7B5C9]">Smart Health App</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close history sidebar"
            className="rounded-lg p-1.5 text-[#A7B5C9] hover:bg-[#172840] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleNewSearch}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#20BFD5]/35 bg-[#121F33] px-3.5 py-2 text-xs font-semibold text-[#F1F5FA] shadow-sm transition hover:border-[#20BFD5] hover:bg-[#172840]"
        >
          <Plus className="h-4 w-4 text-[#20BFD5]" />
          New Search
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        <div>
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A7B5C9]">
              History
            </span>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-[10px] font-semibold text-[#A7B5C9] transition hover:text-red-400"
              >
                Clear
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="mx-1 rounded-xl border border-dashed border-[#24364D] bg-[#0D1628]/70 px-3 py-4 text-center text-[11px] text-[#A7B5C9]">
              Your past searches and chats will appear here.
            </div>
          ) : (
            <div className="space-y-1">
              {history.map((item) => {
                const Icon = kindIcon(item.kind);
                const active = activeHistoryId === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openHistoryItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openHistoryItem(item);
                      }
                    }}
                    className={`group flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? "border border-[#20BFD5]/35 bg-[#172840] text-[#F1F5FA]"
                        : "border border-transparent text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? "text-[#20BFD5]" : "text-[#A7B5C9]/80"
                      }`}
                    />
                    <span className="flex-1 truncate">{item.title}</span>
                    <button
                      type="button"
                      aria-label="Delete history item"
                      onClick={(e) => handleDeleteHistory(e, item.id)}
                      className="rounded-md p-1 text-[#A7B5C9]/60 opacity-0 transition hover:bg-red-500/15 hover:text-red-400 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {visibleRecentScans.length > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#A7B5C9]">
                Scanned Rx
              </span>
              <Link
                href="/dashboard/history"
                className="text-[10px] font-semibold text-[#20BFD5] hover:underline"
              >
                All
              </Link>
            </div>
            <div className="space-y-1">
              {visibleRecentScans.map((rx) => (
                <Link
                  key={rx.id}
                  href={`/dashboard/results/${rx.id}`}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs text-[#A7B5C9] transition hover:bg-[#121F33] hover:text-[#F1F5FA]"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#398BFF]" />
                  <span className="truncate">{rx.title}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-[#24364D]/80 px-2.5 py-2.5 md:hidden">
        <div className="grid grid-cols-2 gap-1">
          {SECTION_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                activeSection === item.id
                  ? "bg-[#172840] text-[#20BFD5]"
                  : "text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-[#24364D]/80 px-2.5 pb-14 pt-3 lg:pb-12">
        <Link
          href={isAuthenticated ? "/dashboard" : "/login"}
          className="flex items-center justify-between rounded-xl border border-[#24364D] bg-[#121F33] px-3 py-2.5 text-xs font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/45"
        >
          <span className="flex items-center gap-2">
            {isAuthenticated ? (
              <LayoutDashboard className="h-4 w-4 text-[#20BFD5]" />
            ) : (
              <Lock className="h-4 w-4 text-[#20BFD5]" />
            )}
            {isAuthenticated ? `Dashboard (${initials})` : "Sign In"}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#A7B5C9]" />
        </Link>

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#080E1B] text-[#F1F5FA]">
      {/* Sticky Left History Sidebar */}
      <aside
        className={`no-print hidden shrink-0 overflow-hidden border-r border-[#24364D] transition-all duration-300 lg:block ${
          sidebarOpen ? "w-68" : "w-0 border-r-0"
        }`}
      >
        <div className="sticky top-0 h-screen w-68">
          {renderSidebarContent()}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-[#080E1B]/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="relative z-10 h-full w-72 border-r border-[#24364D] shadow-2xl"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Multi-Screen Full-Viewport Web Application */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Navbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#24364D]/80 bg-[#080E1B]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open history sidebar"
              className="rounded-xl border border-[#24364D] bg-[#121F33] p-2 text-[#F1F5FA] lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle history sidebar"
              className="hidden rounded-xl border border-[#24364D] bg-[#121F33] p-2 text-[#A7B5C9] transition hover:border-[#20BFD5]/50 hover:text-[#F1F5FA] lg:inline-flex"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4.5 w-4.5" />
              ) : (
                <PanelLeftOpen className="h-4.5 w-4.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("home")}
              className="text-sm font-bold text-[#F1F5FA] lg:hidden"
            >
              Prescription <span className="text-[#20BFD5]">AI</span>
            </button>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {SECTION_LINKS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border border-[#20BFD5]/40 bg-[#172840] text-[#20BFD5]"
                      : "text-[#A7B5C9] hover:bg-[#121F33] hover:text-[#F1F5FA]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="hidden items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 sm:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            )}
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B] shadow-md shadow-[#20BFD5]/20 transition hover:brightness-110"
            >
              {isAuthenticated ? "Dashboard" : "Login"}
            </Link>
          </div>
        </header>

        {/* PAGE 1: FULL VIEWPORT HOME — Hero + Generic Formula Search + Upload & Scan + 85% Safety Rule */}
        <section
          id="home"
          className="medical-grid-bg relative flex min-h-[calc(100vh-4rem)] scroll-mt-16 snap-start flex-col justify-center border-b border-[#24364D]/80 py-6"
        >
          <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#20BFD5]/12 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#398BFF]/12 blur-3xl" />

          <div className="mx-auto w-full max-w-6xl space-y-4 px-4 sm:px-6 lg:px-8">
            {/* Compact Top Row: Title + Generic Search + 85% Badge + Mini 3D */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12"
            >
              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#121F33] px-3 py-0.5 text-[11px] font-semibold text-[#20BFD5]">
                    <Sparkles className="h-3 w-3" />
                    Prescription AI
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-950/35 px-3 py-0.5 text-[11px] font-semibold text-amber-300">
                    <ShieldAlert className="h-3 w-3" />
                    85% Clarity Guard Active
                  </span>
                </div>

                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-3xl lg:text-[2.1rem] lg:leading-tight">
                  Scan Prescription &amp;{" "}
                  <span className="bg-gradient-to-r from-[#20BFD5] to-[#398BFF] bg-clip-text text-transparent">
                    Find Cheaper Generic
                  </span>
                </h1>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runGenericLookup(query);
                  }}
                  className="mt-3 flex items-center gap-2 rounded-2xl border border-[#20BFD5]/40 bg-[#0D1628]/95 p-1.5 shadow-[0_12px_30px_-14px_rgba(32,191,213,0.32)] focus-within:border-[#20BFD5]"
                >
                  <Search className="ml-2.5 h-4 w-4 shrink-0 text-[#20BFD5]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type medicine name for generic formula (e.g. Lyrica, Panadol, Augmentin)..."
                    className="flex-1 bg-transparent py-1 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/55 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!query.trim() || loading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-1.5 text-xs font-bold text-[#080E1B] shadow-md transition hover:brightness-110 disabled:opacity-45"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Checking...
                      </>
                    ) : (
                      <>
                        Find Generic
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#A7B5C9]">
                    Try:
                  </span>
                  {QUICK_MEDICINES.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void runGenericLookup(chip)}
                      className="rounded-full border border-[#24364D] bg-[#0D1628] px-2.5 py-0.5 text-[11px] font-medium text-[#A7B5C9] transition hover:border-[#20BFD5]/55 hover:text-[#F1F5FA]"
                    >
                      {chip}
                    </button>
                  ))}
                  <span className="ml-auto hidden text-[11px] text-[#A7B5C9] sm:inline">
                    Below 85% clarity → flagged, never guessed
                  </span>
                </div>
              </div>

              <div className="hidden lg:col-span-4 lg:block">
                <div className="glass-3d rounded-3xl p-1">
                  <div className="h-[155px] overflow-hidden rounded-2xl [&>div]:h-full">
                    <HeroScene3D />
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Instant Search Results */}
            {error && (
              <div className="rounded-2xl border border-red-500/35 bg-red-950/35 px-4 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <AnimatePresence mode="wait">
              {genericResult && (
                <motion.div
                  key={`generic-${genericResult.query}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                >
                  <SimpleGenericCard data={genericResult} />
                </motion.div>
              )}

              {selectedChatHistory && (
                <motion.div
                  key={`chat-${selectedChatHistory.question}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="glass-3d rounded-3xl p-5"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[#24364D]/80 pb-2.5">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#20BFD5]" />
                      <p className="text-sm font-bold text-[#F1F5FA]">
                        {selectedChatHistory.question}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedChatHistory(null)}
                      className="rounded-lg p-1 text-[#A7B5C9] hover:bg-[#172840]"
                      aria-label="Close chat preview"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-[#F1F5FA]/95">
                    {selectedChatHistory.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Upload & Scan Prescription inside Page 1 */}
            <div className="pt-1">
              <PrescriptionUploadScanner compact />
            </div>
          </div>
        </section>

        {/* PAGE 2: FULL VIEWPORT FEATURES */}
        <section
          id="features"
          className="flex min-h-[calc(100vh-4rem)] scroll-mt-16 snap-start flex-col justify-center border-b border-[#24364D]/80 bg-[#0D1628] py-12"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full border border-[#20BFD5]/30 bg-[#20BFD5]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#20BFD5]">
                Features
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
                Everything You Need in One Place
              </h2>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                Clean, decent tools designed so anyone can understand their
                medicines easily.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 [perspective:1200px]">
              {FEATURES.map((f, i) => {
                const Icon = f.icon;
                return (
                  <motion.div
                    key={f.title}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ y: -5, rotateX: 2, rotateY: -2 }}
                    className="glass-3d rounded-3xl p-6 transition hover:border-[#20BFD5]/45"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#20BFD5]/30 bg-[#0D1628] text-[#20BFD5]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full border border-[#24364D] bg-[#080E1B] px-2.5 py-0.5 text-[11px] font-semibold text-[#A7B5C9]">
                        {f.badge}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#F1F5FA]">
                      {f.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A7B5C9]">
                      {f.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PAGE 3: FULL VIEWPORT HOW IT WORKS */}
        <section
          id="how-it-works"
          className="flex min-h-[calc(100vh-4rem)] scroll-mt-16 snap-start flex-col justify-center border-b border-[#24364D]/80 bg-[#080E1B] py-12"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full border border-[#398BFF]/30 bg-[#398BFF]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#398BFF]">
                How It Works
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
                Four Simple Steps
              </h2>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                From handwritten paper to clear medicine info and cheaper
                generic options.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.num}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: i * 0.06 }}
                    className="glass-3d rounded-3xl p-6 transition hover:-translate-y-1 hover:border-[#20BFD5]/45"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-md">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-2xl font-black text-[#24364D]">
                        {s.num}
                      </span>
                    </div>
                    <h3 className="mt-5 text-base font-bold text-[#F1F5FA]">
                      {s.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A7B5C9]">
                      {s.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PAGE 4: FULL VIEWPORT 85% SAFETY GUARD */}
        <section
          id="safety"
          className="flex min-h-[calc(100vh-4rem)] scroll-mt-16 snap-start flex-col justify-center border-b border-[#24364D]/80 bg-[#0D1628] py-12"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-950/35 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                85% Clarity Safety Guard
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
                Patient Safety Comes First
              </h2>
              <p className="mt-2 text-sm text-[#A7B5C9]">
                If handwriting clarity is below 85%, our system never guesses or
                prescribes — it alerts you to confirm with your doctor.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {SAFETY_POINTS.map((p, i) => {
                const Icon = p.icon;
                return (
                  <motion.div
                    key={p.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ delay: i * 0.05 }}
                    className="glass-3d rounded-3xl p-6"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#F1F5FA]">
                      {p.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A7B5C9]">
                      {p.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PAGE 5: FULL VIEWPORT ABOUT & FOOTER */}
        <section
          id="about"
          className="flex min-h-[calc(100vh-4rem)] scroll-mt-16 snap-start flex-col justify-between bg-[#080E1B] py-12"
        >
          <div className="my-auto mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="glass-3d rounded-3xl p-8 text-center sm:p-12">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold text-[#20BFD5]">
                <ShieldCheck className="h-4 w-4" />
                About Prescription AI
              </span>
              <h2 className="mt-4 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
                Simple. Clear. Safe for Everyone.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#A7B5C9] sm:text-base">
                We turn confusing prescriptions and expensive brand medicines
                into plain, easy-to-read information. Always confirm medicines
                and generic switches with a doctor or pharmacist.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection("home")}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-6 py-3 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/25 transition hover:brightness-110"
                >
                  Back to Home
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  href={isAuthenticated ? "/dashboard" : "/register"}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[#24364D] bg-[#121F33] px-6 py-3 text-sm font-semibold text-[#F1F5FA] hover:border-[#20BFD5]/50"
                >
                  {isAuthenticated ? "Open Dashboard" : "Create Free Account"}
                </Link>
              </div>
            </div>
          </div>

          <footer className="mx-auto mt-10 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[#24364D]/70 px-4 pt-5 text-xs text-[#A7B5C9] sm:px-6">
            <p>© 2026 Prescription AI</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/generic-finder" className="hover:text-[#20BFD5]">
                Generic Finder
              </Link>
              <Link href="/privacy" className="hover:text-[#20BFD5]">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-[#20BFD5]">
                Terms
              </Link>
              <Link href="/disclaimer" className="hover:text-[#20BFD5]">
                Disclaimer
              </Link>
              <Link href="/contact" className="hover:text-[#20BFD5]">
                Contact
              </Link>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}
