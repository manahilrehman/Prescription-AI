"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileImage,
  Loader2,
  Lock,
  Pill,
  ScanLine,
  ShieldCheck,
  Tag,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { SafetyBanner } from "@/components/ui/SafetyBanner";
import { useApp } from "@/context/AppContext";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import {
  SCAN_STAGES,
  UNCLEAR_TEXT_FALLBACK,
} from "@/lib/constants/safety";
import type { Prescription } from "@/types/prescription";

const ScanningFrame3D = dynamic(
  () =>
    import("@/components/3d/ScanningFrame3D").then((m) => m.ScanningFrame3D),
  {
    ssr: false,
    loading: () => (
      <div className="h-[340px] w-full animate-pulse rounded-3xl border border-[#24364D] bg-[#0D1628]" />
    ),
  }
);

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX_BYTES = 10 * 1024 * 1024;

interface PrescriptionUploadScannerProps {
  redirectOnComplete?: boolean;
  compact?: boolean;
}

export function PrescriptionUploadScanner({
  redirectOnComplete = false,
  compact = false,
}: PrescriptionUploadScannerProps) {
  const router = useRouter();
  const {
    isConfigured,
    isAuthenticated,
    refreshProfile,
    showToast,
  } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStage, setCurrentStage] = useState<number>(0);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [createdPrescriptionId, setCreatedPrescriptionId] = useState<
    string | null
  >(null);
  const [scannedResult, setScannedResult] = useState<Prescription | null>(null);

  // Inline auth modal when user tries to scan while signed out
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = useCallback(
    (file: File) => {
      setErrorMessage(null);
      setScannedResult(null);
      const lowerName = file.name.toLowerCase();
      const validExt =
        lowerName.endsWith(".jpg") ||
        lowerName.endsWith(".jpeg") ||
        lowerName.endsWith(".png");

      if (!ALLOWED_TYPES.includes(file.type.toLowerCase()) && !validExt) {
        const msg =
          "Unsupported file format. Please upload a JPG, JPEG, or PNG image.";
        setErrorMessage(msg);
        showToast({
          title: "Invalid file type",
          description: msg,
          variant: "error",
        });
        return;
      }

      if (file.size <= 0 || file.size > MAX_BYTES) {
        const msg = "File size must be under 10 MB.";
        setErrorMessage(msg);
        showToast({
          title: "File too large",
          description: msg,
          variant: "error",
        });
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const objUrl = URL.createObjectURL(file);
      setSelectedFile(file);
      setPreviewUrl(objUrl);
      setCreatedPrescriptionId(null);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ""));
      }
    },
    [previewUrl, showToast, title]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const removeImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setErrorMessage(null);
    setUploadProgress(0);
    setCreatedPrescriptionId(null);
    setScannedResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadFileWithProgress = (
    file: File,
    rxTitle: string
  ): Promise<{ id: string }> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/prescriptions/upload");

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300 && parsed.prescription?.id) {
            resolve({ id: parsed.prescription.id });
          } else {
            reject(
              new Error(
                parsed.error || `Upload failed with status ${xhr.status}.`
              )
            );
          }
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}.`));
        }
      };

      xhr.onerror = () => {
        reject(new Error("Network error while uploading prescription image."));
      };

      const formData = new FormData();
      formData.append("file", file);
      if (rxTitle.trim()) {
        formData.append("title", rxTitle.trim());
      }
      xhr.send(formData);
    });
  };

  const runUploadAndScan = async () => {
    if (!selectedFile) {
      setErrorMessage("Please select a JPG, JPEG, or PNG prescription image.");
      return;
    }

    if (!isConfigured) {
      setErrorMessage(
        "Backend services are not configured yet. Configure Supabase and Gemini keys in .env.local to scan prescriptions."
      );
      return;
    }

    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    setErrorMessage(null);
    setScannedResult(null);
    setIsProcessing(true);
    setCurrentStage(0);
    setUploadProgress(0);

    try {
      let rxId = createdPrescriptionId;

      if (!rxId) {
        const uploaded = await uploadFileWithProgress(selectedFile, title);
        rxId = uploaded.id;
        setCreatedPrescriptionId(rxId);
      }

      setUploadProgress(100);
      setCurrentStage(1);

      const processController = new AbortController();
      const processTimeout = window.setTimeout(
        () => processController.abort(),
        60_000
      );
      let processRes: Response;
      try {
        processRes = await fetch(`/api/prescriptions/${rxId}/process`, {
          method: "POST",
          signal: processController.signal,
        });
      } finally {
        window.clearTimeout(processTimeout);
      }
      setCurrentStage(2);

      const processJson = await processRes.json();

      if (!processRes.ok) {
        setIsProcessing(false);
        const msg =
          processJson.error ||
          "Prescription AI processing failed. Your original image was saved and can be retried.";
        setErrorMessage(msg);
        showToast({
          title: "Processing failed",
          description: msg,
          variant: "error",
        });
        return;
      }

      setCurrentStage(3);
      const rx = processJson.prescription as Prescription;
      setScannedResult(rx);
      setIsProcessing(false);

      showToast({
        title: "Scan complete",
        description:
          "Review the extracted timing details below and verify against your original prescription.",
        variant: "warning",
      });

      if (redirectOnComplete) {
        router.push(`/dashboard/results/${rxId}`);
      }
    } catch (err) {
      setIsProcessing(false);
      const isAbort = err instanceof Error && err.name === "AbortError";
      const msg = isAbort
        ? "AI scan timed out waiting for Gemini (server high demand). Please click Retry AI Scan, or try setting GEMINI_MODEL=gemini-2.5-flash in .env.local."
        : err instanceof Error
        ? err.message
        : "Upload or processing failed.";
      setErrorMessage(msg);
      showToast({
        title: isAbort ? "AI scan timed out" : "Upload failed",
        description: msg,
        variant: "error",
      });
    }
  };

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setLoginError("Supabase authentication is not configured.");
      return;
    }

    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) {
        setLoginError(error.message);
        return;
      }
      await refreshProfile();
      setAuthModalOpen(false);
      showToast({
        title: "Signed in",
        description: "Click Upload & Scan Prescription to process your image.",
        variant: "success",
      });
    } finally {
      setSigningIn(false);
    }
  };

  const scannedMeds = scannedResult?.prescription_medicines ?? [];

  return (
    <div className="space-y-6">
      {/* UPLOAD & LIVE SCAN PANEL */}
      <AnimatePresence mode="wait">
        {isProcessing ? (
          <motion.div
            key="scanning"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-6">
              <ScanningFrame3D
                imageUrl={previewUrl}
                stageIndex={currentStage}
              />
            </div>

            <div className="glass-elevated flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#20BFD5]">
                  <ScanLine className="h-4 w-4 animate-pulse" />
                  Scanning Prescription
                </div>
                <h3 className="mt-2 text-xl font-extrabold text-[#F1F5FA]">
                  Uploading &amp; Analyzing via Gemini...
                </h3>
                <p className="mt-1 text-xs text-[#A7B5C9]">
                  Upload Progress: {uploadProgress}%
                </p>

                <div className="mt-5 space-y-3">
                  {SCAN_STAGES.map((stage, idx) => {
                    const done = idx < currentStage;
                    const active = idx === currentStage;
                    return (
                      <div
                        key={stage.id}
                        className={`flex items-start gap-3 rounded-2xl border p-3 transition-all ${
                          active
                            ? "border-[#20BFD5] bg-[#20BFD5]/10"
                            : done
                            ? "border-emerald-500/35 bg-emerald-500/10"
                            : "border-[#24364D] bg-[#0D1628]/70 opacity-60"
                        }`}
                      >
                        <div className="mt-0.5">
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                          ) : active ? (
                            <Loader2 className="h-5 w-5 animate-spin text-[#20BFD5]" />
                          ) : (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full border border-[#24364D] text-[10px] font-bold text-[#A7B5C9]">
                              {stage.id}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#F1F5FA]">
                            {stage.id}. {stage.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#A7B5C9]">
                            {stage.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#0D1628]">
                <motion.div
                  initial={{ width: "10%" }}
                  animate={{ width: `${(currentStage + 1) * 25}%` }}
                  transition={{ duration: 0.45 }}
                  className="h-full bg-gradient-to-r from-[#20BFD5] to-[#398BFF]"
                />
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            {/* Drag & drop */}
            <div className="glass-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
              <div className="mb-4">
                <label
                  htmlFor="inline-rx-title"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#A7B5C9]"
                >
                  Prescription Label (Optional)
                </label>
                <input
                  id="inline-rx-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Outpatient Consultation"
                  className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] placeholder-[#A7B5C9]/50 outline-none focus:border-[#20BFD5]"
                />
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`flex ${
                  compact ? "min-h-[165px] p-4" : "min-h-[260px] p-6"
                } flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all ${
                  dragActive
                    ? "border-[#20BFD5] bg-[#20BFD5]/12 shadow-[0_0_36px_-8px_rgba(32,191,213,0.45)]"
                    : "border-[#20BFD5]/45 bg-[#0D1628]/85 shadow-[0_0_28px_-12px_rgba(32,191,213,0.28)] hover:border-[#20BFD5]"
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#20BFD5] to-[#398BFF] text-[#080E1B] shadow-lg shadow-[#20BFD5]/25">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <h3 className="mt-3.5 text-base font-bold text-[#F1F5FA] sm:text-lg">
                  Drag &amp; Drop Prescription Image
                </h3>
                <p className="mt-1 max-w-sm text-xs text-[#A7B5C9] sm:text-sm">
                  Supports <strong className="text-[#F1F5FA]">JPG</strong>,{" "}
                  <strong className="text-[#F1F5FA]">JPEG</strong>, and{" "}
                  <strong className="text-[#F1F5FA]">PNG</strong> (max 10 MB).
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                  }}
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#24364D] bg-[#172840] px-5 py-2.5 text-sm font-semibold text-[#F1F5FA] transition hover:border-[#20BFD5]"
                >
                  <FileImage className="h-4 w-4 text-[#20BFD5]" />
                  Browse Image
                </button>
              </div>

              {errorMessage && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-950/35 p-3.5 text-xs text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#20BFD5]/25 bg-[#0D1628] p-2.5 text-[11px] text-[#A7B5C9]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#20BFD5]" />
                <p>
                  <strong className="text-[#F1F5FA]">85% Safety Guard:</strong>{" "}
                  If handwriting clarity is below 85%, it will not guess or
                  prescribe — it flags the line for doctor verification.
                </p>
              </div>
            </div>

            {/* Preview & Scan CTA */}
            <div className="glass-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#F1F5FA]">
                    Selected Image
                  </h3>
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                {previewUrl && selectedFile ? (
                  <div className="mt-3 overflow-hidden rounded-2xl border border-[#24364D] bg-[#0D1628] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Uploaded prescription preview"
                      className={`${
                        compact ? "max-h-40" : "max-h-56"
                      } w-full rounded-xl bg-[#080E1B] object-contain`}
                    />
                    <div className="mt-2 flex items-center justify-between px-2 py-1 text-xs text-[#A7B5C9]">
                      <span className="truncate font-medium text-[#F1F5FA]">
                        {selectedFile.name}
                      </span>
                      <span className="shrink-0">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`mt-3 flex ${
                      compact ? "h-40 p-4" : "h-56 p-6"
                    } flex-col items-center justify-center rounded-2xl border border-[#24364D] bg-[#0D1628]/70 text-center`}
                  >
                    <FileImage className="h-10 w-10 text-[#24364D]" />
                    <p className="mt-2 text-sm font-medium text-[#A7B5C9]">
                      No prescription selected yet
                    </p>
                    <p className="mt-1 text-xs text-[#A7B5C9]/70">
                      Select an image to preview and scan.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                {!isAuthenticated && (
                  <p className="flex items-center gap-1.5 text-xs text-[#A7B5C9]">
                    <Lock className="h-3.5 w-3.5 text-[#20BFD5]" />
                    <span>
                      Sign-in required to scan &amp; save to your private account.
                    </span>
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void runUploadAndScan()}
                  disabled={!selectedFile}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] py-3.5 text-sm font-bold text-[#080E1B] shadow-lg shadow-[#20BFD5]/20 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ScanLine className="h-4.5 w-4.5" />
                  {createdPrescriptionId
                    ? "Retry AI Scan"
                    : "Upload & Scan Prescription"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* INLINE RESULTS UNDERNEATH UPLOADER AFTER SCAN */}
      {scannedResult && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-elevated rounded-3xl p-6 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#24364D] pb-5 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                Pending Human Verification
              </span>
              <h3 className="mt-2.5 text-xl font-extrabold text-[#F1F5FA] sm:text-2xl">
                {scannedResult.title}
              </h3>
              {(scannedResult.doctor_name ||
                scannedResult.clinic_name ||
                scannedResult.prescription_date) && (
                <p className="mt-1 text-xs text-[#A7B5C9]">
                  {[
                    scannedResult.doctor_name
                      ? `Doctor: ${scannedResult.doctor_name}`
                      : null,
                    scannedResult.clinic_name
                      ? `Clinic: ${scannedResult.clinic_name}`
                      : null,
                    scannedResult.prescription_date
                      ? `Date: ${scannedResult.prescription_date}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              )}
            </div>
            <Link
              href={`/dashboard/results/${scannedResult.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-4 py-2.5 text-xs font-bold text-[#080E1B] hover:brightness-110"
            >
              Edit &amp; Confirm in Full View
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {scannedMeds.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-[#24364D] bg-[#0D1628] p-6 text-center text-sm text-[#A7B5C9]">
              {UNCLEAR_TEXT_FALLBACK}
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {scannedMeds.map((med) => {
                const name =
                  med.confirmed_medicine_name || med.extracted_name;
                const cheaper = med.cheaper_generic_option ?? null;

                return (
                  <div
                    key={med.id}
                    className="rounded-2xl border border-[#24364D] bg-[#0D1628] p-5"
                  >
                    {/* Honest 85% Clarity Guard Warning for unclear / unreadable lines */}
                    {(med.extraction_status === "unclear" ||
                      med.extraction_status === "unreadable" ||
                      med.extraction_status === "missing" ||
                      !name) && (
                      <div className="mb-3 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-200">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                        <span>
                          <strong>Clarity below 85% safe threshold:</strong>{" "}
                          This entry is unclear and will not be prescribed or
                          guessed. Verify directly with your doctor or
                          pharmacist.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#20BFD5]">
                          Medicine
                        </p>
                        <p className="mt-1 text-base font-extrabold text-[#F1F5FA]">
                          {name || UNCLEAR_TEXT_FALLBACK}
                        </p>
                        {med.generic_name && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#20BFD5]/35 bg-[#20BFD5]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#20BFD5]">
                            Generic Formula: {med.generic_name}
                          </span>
                        )}
                      </div>

                      <div>
                        <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#398BFF]">
                          <Pill className="h-3.5 w-3.5" />
                          How Much to Take
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#F1F5FA]">
                          {med.dosage ||
                            med.instructions ||
                            UNCLEAR_TEXT_FALLBACK}
                        </p>
                        {(med.strength || med.dosage_form) && (
                          <p className="mt-0.5 text-xs text-[#A7B5C9]">
                            {[med.strength, med.dosage_form]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                          <Clock className="h-3.5 w-3.5" />
                          When to Take It
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#F1F5FA]">
                          {med.timing ||
                            med.frequency ||
                            UNCLEAR_TEXT_FALLBACK}
                        </p>
                        {med.timing && med.frequency && (
                          <p className="mt-0.5 text-xs text-[#A7B5C9]">
                            Frequency: {med.frequency}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Show verified cheaper generic option in plain, simple language */}
                    {cheaper && (() => {
                      const cleanGeneric = cheaper.brand_name
                        .replace(/\s*\(Reference Brand:[^)]*\)\s*/i, "")
                        .replace(/\s*\(Generic\)\s*/i, "")
                        .trim();
                      const brandP =
                        cheaper.reference_brand_price < 1
                          ? cheaper.reference_brand_price.toFixed(3)
                          : cheaper.reference_brand_price.toFixed(2);
                      const genP =
                        cheaper.price < 1
                          ? cheaper.price.toFixed(3)
                          : cheaper.price.toFixed(2);
                      const pct =
                        cheaper.reference_brand_price > 0
                          ? Math.round(
                              ((cheaper.reference_brand_price - cheaper.price) /
                                cheaper.reference_brand_price) *
                                100
                            )
                          : null;

                      return (
                        <div className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                              <Tag className="h-3.5 w-3.5" />
                              Cheaper option with the same formula
                            </span>
                            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-200">
                              {cheaper.currency} {genP} vs {cheaper.reference_currency} {brandP}
                              {pct && pct > 0 ? ` (${pct}% cheaper)` : ""}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-[#F1F5FA]">
                            Formula:{" "}
                            <strong className="text-[#20BFD5]">
                              {cheaper.generic_name}
                            </strong>{" "}
                            → Ask your pharmacist for{" "}
                            <strong className="text-emerald-300">
                              {cleanGeneric}
                            </strong>
                          </p>
                          <details className="mt-1.5 text-[11px] text-[#A7B5C9]">
                            <summary className="cursor-pointer font-medium hover:text-[#F1F5FA]">
                              Technical details
                            </summary>
                            <p className="mt-1">
                              {cheaper.strength} • {cheaper.dosage_form} •{" "}
                              {cheaper.pack_size} • Source: {cheaper.source_name}{" "}
                              ({cheaper.effective_date})
                            </p>
                          </details>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-5">
            <SafetyBanner variant="notice" />
          </div>
        </motion.div>
      )}

      {/* Inline Sign-In Modal for Homepage Convenience */}
      <Modal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title="Sign In to Scan Prescription"
        subtitle="Your selected image stays ready—sign in to upload securely and run Gemini AI extraction."
      >
        {loginError && (
          <div className="mb-4 rounded-xl border border-red-500/35 bg-red-950/35 p-3 text-xs text-red-200">
            {loginError}
          </div>
        )}
        <form onSubmit={handleInlineLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-[#A7B5C9]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#A7B5C9]">
              Password
            </label>
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Your password"
              className="mt-1.5 w-full rounded-xl border border-[#24364D] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F1F5FA] outline-none focus:border-[#20BFD5]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href="/register"
              className="text-xs font-semibold text-[#20BFD5] hover:underline"
            >
              Need an account? Create one
            </Link>
            <button
              type="submit"
              disabled={signingIn}
              className="rounded-xl bg-gradient-to-r from-[#20BFD5] to-[#398BFF] px-5 py-2.5 text-sm font-bold text-[#080E1B] hover:brightness-110 disabled:opacity-50"
            >
              {signingIn ? "Signing In..." : "Sign In"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
