"use client";

import React from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { MEDICAL_SAFETY_NOTICE } from "@/lib/constants/safety";

interface SafetyBannerProps {
  variant?: "notice" | "needs-verification";
  customMessage?: string;
}

export function SafetyBanner({
  variant = "notice",
  customMessage,
}: SafetyBannerProps) {
  if (variant === "needs-verification") {
    return (
      <div className="rounded-2xl border border-red-500/35 bg-red-950/35 p-4 shadow-lg backdrop-blur-md">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-xl bg-red-500/20 p-2 text-red-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-red-200">
              Human Verification Required
            </h4>
            <p className="mt-1 text-sm leading-relaxed text-red-200/90">
              {customMessage ??
                "One or more extracted lines are unclear, unreadable, or unverified. Verify every entry directly against your physical prescription with your doctor or pharmacist."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-950/25 p-4 shadow-sm backdrop-blur-md">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-amber-500/15 p-2 text-amber-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Important Medical Safety Notice
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#F1F5FA]/90">
            {customMessage ?? MEDICAL_SAFETY_NOTICE}
          </p>
        </div>
      </div>
    </div>
  );
}
