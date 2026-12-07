"use client";

/**
 * PRESCRIPTION IMAGE UPLOAD PAGE (/dashboard/upload)
 * Renders the PrescriptionUploadScanner UI (see src/components/prescription/PrescriptionUploadScanner.tsx).
 */

import React from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PrescriptionUploadScanner } from "@/components/prescription/PrescriptionUploadScanner";
import { SafetyBanner } from "@/components/ui/SafetyBanner";

export default function UploadPrescriptionPage() {
  return (
    <DashboardShell
      title="Upload Prescription"
      subtitle="Store your original prescription securely and extract structured details via Google Gemini"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <PrescriptionUploadScanner redirectOnComplete />
        <SafetyBanner variant="notice" />
      </div>
    </DashboardShell>
  );
}
