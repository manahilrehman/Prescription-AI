"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BellRing,
  BookmarkCheck,
  Box,
  Cpu,
  Database,
  Eye,
  FileSearch,
  FileText,
  Layers,
  Mic,
  Pill,
  Rocket,
  ScanText,
  Server,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Store,
  UploadCloud,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { SafetyBanner } from "@/components/ui/SafetyBanner";

const PresentationScene3D = dynamic(
  () =>
    import("@/components/3d/PresentationScene3D").then(
      (m) => m.PresentationScene3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[360px] w-full animate-pulse rounded-3xl border border-[#24364D] bg-[#0D1628]" />
    ),
  }
);

const problemPoints = [
  {
    title: "Illegible Medical Handwriting",
    desc: "Doctors often write prescriptions quickly during busy clinics, making medicine names and numbers difficult to read.",
  },
  {
    title: "Dosage & Timing Confusion",
    desc: "Patients can misinterpret medical abbreviations (OD, BD, HS, q8h), creating avoidable medication risks.",
  },
  {
    title: "Hidden Generic Information",
    desc: "Patients frequently buy costly brand-name drugs without knowing generic formulations exist to discuss with a pharmacist.",
  },
  {
    title: "Limitations of Standard Scanners",
    desc: "Basic document scanners capture pixels only—they do not structure medical fields or warn when handwriting is ambiguous.",
  },
];

const workflowSteps = [
  {
    num: 1,
    title: "User uploads prescription",
    detail:
      "Patient or caregiver drags and drops a JPG, JPEG, or PNG photo of the physical prescription with instant format validation.",
    icon: UploadCloud,
  },
  {
    num: 2,
    title: "Image is processed",
    detail:
      "The image enters a 3D scanning frame where resolution, contrast, and orientation are normalized for inspection.",
    icon: FileSearch,
  },
  {
    num: 3,
    title: "AI extracts text",
    detail:
      "Multimodal AI vision interprets handwritten lines and clinical dosage notations into structured medical attributes.",
    icon: ScanText,
  },
  {
    num: 4,
    title: "Medicine information is structured",
    detail:
      "Extracted items are mapped into a clean Medicine Name, Dosage, Timing, and Instructions table.",
    icon: Layers,
  },
  {
    num: 5,
    title: "Unclear information is highlighted",
    detail:
      "Any entry falling below the 85% clarity threshold is highlighted in red with an explicit consultation warning.",
    icon: ShieldAlert,
  },
  {
    num: 6,
    title: "User verifies the information",
    detail:
      "Users can inline-edit extracted text, compare generic medicine info safely, and cross-check with the original prescription.",
    icon: UserCheck,
  },
  {
    num: 7,
    title: "Prescription is saved",
    detail:
      "Verified digital summaries are archived in Prescription History and can be printed or downloaded anytime.",
    icon: BookmarkCheck,
  },
];

const techStack = [
  {
    name: "Next.js",
    role: "Modern React framework powering server-rendered pages, routing, and API endpoints.",
    tag: "Core Framework",
  },
  {
    name: "React",
    role: "Component-driven architecture powering responsive dashboards, interactive tables, and editing.",
    tag: "UI Engine",
  },
  {
    name: "Tailwind CSS",
    role: "Utility-first styling system enabling dark glassmorphism, clean spacing, and responsive grids.",
    tag: "Design System",
  },
  {
    name: "Three.js",
    role: "WebGL 3D graphics engine rendering floating prescription models, capsules, and scanning beams.",
    tag: "3D Visualization",
  },
  {
    name: "Supabase",
    role: "Cloud authentication, secure file storage, and real-time healthcare data infrastructure.",
    tag: "Cloud Platform",
  },
  {
    name: "PostgreSQL",
    role: "Relational database layer organizing user accounts, prescription records, and medicine catalogs.",
    tag: "Relational Data",
  },
  {
    name: "AI Vision Processing",
    role: "Multimodal vision models (OpenAI / Groq Vision) engineered to interpret medical handwriting.",
    tag: "Vision Intelligence",
  },
];

const keyFeatures = [
  {
    title: "AI Prescription Reading",
    desc: "Four-stage intelligent scanning pipeline with live 3D laser sweep visualization.",
    icon: ScanText,
  },
  {
    title: "Structured Digital Table",
    desc: "Clean columns for Medicine Name, Dosage, Timing, and Instructions with inline editing.",
    icon: FileText,
  },
  {
    title: "<85% Safety Warning Rule",
    desc: "Automatic alert highlighting uncertain handwriting so nothing ambiguous is assumed.",
    icon: AlertCircle,
  },
  {
    title: "Generic Info Comparison",
    desc: "Side-by-side informational comparison with mandatory pharmacist confirmation notice.",
    icon: Pill,
  },
  {
    title: "Searchable Rx History",
    desc: "Filter by date, sort records, inspect details, and confirm safely before deleting.",
    icon: BookmarkCheck,
  },
  {
    title: "Interactive 3D + Fallback",
    desc: "Hardware-accelerated Three.js visuals with graceful 2D fallback across all devices.",
    icon: Box,
  },
];

const futureScope = [
  {
    title: "Voice Output",
    desc: "Planned text-to-speech readout in multiple languages for elderly or visually impaired patients.",
    icon: Mic,
  },
  {
    title: "Medicine Reminders",
    desc: "Planned scheduled dose alerts synchronized with morning, afternoon, and bedtime timings.",
    icon: BellRing,
  },
  {
    title: "Mobile Application",
    desc: "Planned cross-platform iOS and Android companion app with instant camera capture.",
    icon: Smartphone,
  },
  {
    title: "Live Pharmacy Stock Integration",
    desc: "Planned real-time availability and verified pricing lookup across licensed pharmacies.",
    icon: Store,
  },
];

const architectureNodes = [
  {
    id: "user",
    title: "User",
    subtitle: "Patient / Caregiver",
    detail:
      "Captures or uploads a handwritten prescription image via drag-and-drop and reviews digital outputs.",
    icon: UserCheck,
  },
  {
    id: "frontend",
    title: "Next.js Web Interface",
    subtitle: "React + Tailwind CSS + Three.js",
    detail:
      "Provides responsive dark SaaS UI, interactive 3D scanning visualization, inline table editing, and safety notices.",
    icon: Box,
  },
  {
    id: "api",
    title: "API & Validation Layer",
    subtitle: "Secure Request Processing",
    detail:
      "Validates uploads, enforces access controls, applies the <85% clarity threshold rule, and coordinates AI Vision.",
    icon: Server,
  },
  {
    id: "vision",
    title: "AI Vision Processing",
    subtitle: "Handwriting Recognition Engine",
    detail:
      "Interprets medical handwriting and structures medicine names, dosages, timings, and clarity scores.",
    icon: Cpu,
  },
  {
    id: "db",
    title: "Healthcare Data Store",
    subtitle: "PostgreSQL + Encrypted Storage",
    detail:
      "Stores user profiles, prescription history, medicine items, and generic medicine references.",
    icon: Database,
  },
  {
    id: "results",
    title: "Digital Prescription Results",
    subtitle: "Structured Table, Safety Alerts & Print Summary",
    detail:
      "Presents verified medicine schedules, highlights unclear entries, and exports printable summaries.",
    icon: Eye,
  },
];

export default function Presentation3DPage() {
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);
  const [activeArchId, setActiveArchId] = useState<string>("frontend");

  const activeWorkflow = workflowSteps[activeWorkflowIdx];
  const activeArch =
    architectureNodes.find((n) => n.id === activeArchId) ?? architectureNodes[1];

  return (
    <div className="min-h-screen flex flex-col bg-[#080E1B] text-[#F1F5FA]">
      <Navbar />

      {/* SECTION 1: PROJECT INTRODUCTION */}
      <section className="medical-grid-bg relative flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center overflow-hidden border-b border-[#24364D] py-12">
        <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#20BFD5]/18 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#398BFF]/18 blur-3xl" />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#20BFD5]/40 bg-[#121F33] px-3.5 py-1.5 text-xs font-bold text-[#20BFD5]">
              <Box className="h-4 w-4" />
              Interactive 3D Technology Exhibition
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#F1F5FA] sm:text-5xl sm:leading-[1.12]">
              Reimagining Prescription Understanding with{" "}
              <span className="bg-gradient-to-r from-[#20BFD5] to-[#398BFF] bg-clip-text text-transparent">
                AI
              </span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#A7B5C9]">
              <strong>Doctor&apos;s Prescription Digitizer &amp; Assistant</strong>{" "}
              transforms complex handwritten prescriptions into clear digital
              medicine tables, informational generic references, and
              clarity-guarded safety summaries.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#workflow-3d"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-3 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition hover:brightness-110"
              >
                Explore Interactive Workflow
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#121F33] px-5 py-3 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50"
              >
                Open Scanner
              </Link>
            </div>
          </motion.div>

          <div className="lg:col-span-6">
            <PresentationScene3D
              mode="intro"
              heightClass="h-[380px] sm:h-[430px]"
            />
          </div>
        </div>
      </section>

      {/* SECTION 2: PROBLEM VISUALIZATION */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center bg-[#0D1628] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <PresentationScene3D mode="problem" heightClass="h-[360px]" />
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6">
              <span className="inline-block rounded-full border border-red-500/35 bg-red-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-red-300">
                Problem Visualization
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
                Why Handwritten Prescriptions Need Digital Clarity
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {problemPoints.map((pt, idx) => (
                  <motion.div
                    key={pt.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.06 }}
                    className="glass-card rounded-2xl border-l-4 border-l-red-400 p-4"
                  >
                    <h3 className="text-sm font-bold text-[#F1F5FA]">
                      {pt.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A7B5C9]">
                      {pt.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: OUR SOLUTION */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center border-y border-[#24364D] bg-[#080E1B] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
              Our Solution
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
              Handwritten Prescription → AI Processing → Digital Prescription
            </h2>
            <p className="mt-3 text-sm text-[#A7B5C9] sm:text-base">
              See how unstructured handwritten paper passes through intelligent
              processing to emerge as a structured, safety-verified digital
              medicine table.
            </p>
          </div>

          <div className="mt-10">
            <PresentationScene3D
              mode="solution"
              activeStep={activeWorkflowIdx}
              heightClass="h-[380px] sm:h-[420px]"
            />
          </div>
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE PROJECT WORKFLOW */}
      <section id="workflow-3d" className="flex min-h-[calc(100vh-4.5rem)] scroll-mt-18 snap-start flex-col justify-center bg-[#0D1628] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#398BFF]/35 bg-[#398BFF]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#398BFF]">
              Interactive Workflow
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
              Explore All 7 Pipeline Stages
            </h2>
            <p className="mt-2 text-sm text-[#A7B5C9]">
              Select any stage below to inspect how Prescription AI processes
              data and safeguards clarity.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-1">
              {workflowSteps.map((step, i) => {
                const Icon = step.icon;
                const active = i === activeWorkflowIdx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveWorkflowIdx(i)}
                    className={`flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-[#20BFD5] bg-[#172840] text-[#F1F5FA] shadow-lg shadow-[#20BFD5]/10"
                        : "border-[#24364D] bg-[#121F33] text-[#F1F5FA] hover:border-[#20BFD5]/45"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        active
                          ? "bg-[#20BFD5] text-[#080E1B]"
                          : "bg-[#0D1628] text-[#20BFD5]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          active ? "text-[#20BFD5]" : "text-[#A7B5C9]"
                        }`}
                      >
                        Step {step.num}
                      </p>
                      <p className="text-sm font-bold">{step.title}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="glass-elevated flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-5">
              <div>
                <span className="rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/15 px-3 py-1 text-xs font-bold text-[#20BFD5]">
                  Stage {activeWorkflow.num} of 7
                </span>
                <h3 className="mt-4 text-2xl font-extrabold text-[#F1F5FA]">
                  {activeWorkflow.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A7B5C9]">
                  {activeWorkflow.detail}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-[#24364D] pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setActiveWorkflowIdx((idx) =>
                      idx === 0 ? workflowSteps.length - 1 : idx - 1
                    )
                  }
                  className="rounded-xl border border-[#24364D] bg-[#0D1628] px-4 py-2 text-xs font-semibold text-[#F1F5FA] hover:border-[#20BFD5]"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveWorkflowIdx(
                      (idx) => (idx + 1) % workflowSteps.length
                    )
                  }
                  className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2 text-xs font-bold text-[#080E1B] hover:brightness-110"
                >
                  Next Step →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: TECHNOLOGY STACK */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center border-y border-[#24364D] bg-[#080E1B] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
              Technology Stack
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
              Modern Healthcare &amp; 3D Web Architecture
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 [perspective:1000px]">
            {techStack.map((tech, idx) => (
              <motion.div
                key={tech.name}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -6, rotateY: 4 }}
                className="glass-card rounded-3xl p-5 transition hover:border-[#20BFD5]/45 hover:bg-[#172840]"
              >
                <span className="rounded-full border border-[#20BFD5]/30 bg-[#0D1628] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#20BFD5]">
                  {tech.tag}
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-[#F1F5FA]">
                  {tech.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A7B5C9]">
                  {tech.role}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: KEY FEATURES */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center bg-[#0D1628] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#398BFF]/35 bg-[#398BFF]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#398BFF]">
              Key Features
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
              Interactive Healthcare Capabilities
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                  <h3 className="mt-4 text-base font-bold text-[#F1F5FA]">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#A7B5C9]">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 7: FUTURE SCOPE */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center border-y border-[#24364D] bg-[#080E1B] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
              Planned Future Scope
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
              Upcoming Platform Roadmap
            </h2>
            <p className="mt-2 text-sm text-[#A7B5C9]">
              The capabilities below are planned future enhancements and are not
              part of the current active release.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {futureScope.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-dashed border-[#24364D] bg-[#121F33]/65 p-6"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#24364D] bg-[#0D1628] text-[#20BFD5]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                      Planned
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#F1F5FA]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A7B5C9]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 8: SYSTEM ARCHITECTURE */}
      <section className="flex min-h-[calc(100vh-4.5rem)] snap-start flex-col justify-center bg-[#0D1628] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
              System Architecture
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#F1F5FA]">
              End-to-End Platform Data Flow
            </h2>
            <p className="mt-2 text-sm text-[#A7B5C9]">
              Click any node below to inspect its role in the prescription
              digitization lifecycle.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="flex flex-col items-center space-y-2 lg:col-span-7">
              {architectureNodes.map((node, index) => {
                const Icon = node.icon;
                const selected = node.id === activeArchId;
                return (
                  <React.Fragment key={node.id}>
                    <button
                      type="button"
                      onClick={() => setActiveArchId(node.id)}
                      className={`flex w-full max-w-lg items-center gap-4 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? "border-[#20BFD5] bg-[#172840] text-[#F1F5FA] shadow-xl shadow-[#20BFD5]/10"
                          : "border-[#24364D] bg-[#121F33] text-[#F1F5FA] hover:border-[#20BFD5]/50"
                      }`}
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          selected
                            ? "bg-[#20BFD5] text-[#080E1B]"
                            : "bg-[#0D1628] text-[#20BFD5]"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold">{node.title}</p>
                        <p className="text-xs text-[#A7B5C9]">
                          {node.subtitle}
                        </p>
                      </div>
                      <Sparkles
                        className={`h-4 w-4 ${
                          selected ? "text-[#20BFD5]" : "text-[#24364D]"
                        }`}
                      />
                    </button>
                    {index < architectureNodes.length - 1 && (
                      <motion.div
                        animate={{ y: [0, 3, 0] }}
                        transition={{ repeat: Infinity, duration: 1.8 }}
                        className="text-[#20BFD5]"
                      >
                        <ArrowDown className="h-5 w-5" />
                      </motion.div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="glass-elevated sticky top-24 rounded-3xl p-6 sm:p-8 lg:col-span-5">
              <span className="rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/15 px-3 py-1 text-xs font-bold text-[#20BFD5]">
                Selected Architecture Layer
              </span>
              <h3 className="mt-4 text-2xl font-extrabold text-[#F1F5FA]">
                {activeArch.title}
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#398BFF]">
                {activeArch.subtitle}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#A7B5C9]">
                {activeArch.detail}
              </p>
              <div className="mt-6">
                <SafetyBanner variant="notice" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: FINAL PRESENTATION CTA */}
      <section className="border-t border-[#24364D] bg-gradient-to-r from-[#080E1B] via-[#121F33] to-[#172840] py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#20BFD5]/35 bg-[#20BFD5]/15 text-[#20BFD5]">
            <Rocket className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-3xl font-extrabold text-[#F1F5FA] sm:text-4xl">
            Making Healthcare Information Easier to Understand
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#A7B5C9] sm:text-base">
            Experience the full Prescription AI workflow — from uploading a
            handwritten prescription and inspecting the 3D scan to reviewing
            structured medicine tables and history.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-7 py-3.5 text-sm font-bold text-[#080E1B] shadow-xl shadow-[#20BFD5]/25 transition hover:brightness-110"
            >
              Explore Application
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-2xl border border-[#24364D] bg-[#121F33] px-7 py-3.5 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]/50"
            >
              Open User Dashboard
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
