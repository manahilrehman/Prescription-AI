"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";

const variantStyles = {
  success: {
    border: "border-emerald-500/30 bg-[#121F33]/95",
    iconBg: "bg-emerald-500/15 text-emerald-400",
    Icon: CheckCircle2,
  },
  warning: {
    border: "border-amber-500/30 bg-[#121F33]/95",
    iconBg: "bg-amber-500/15 text-amber-400",
    Icon: AlertTriangle,
  },
  error: {
    border: "border-red-500/35 bg-[#121F33]/95",
    iconBg: "bg-red-500/15 text-red-400",
    Icon: XCircle,
  },
  info: {
    border: "border-[#20BFD5]/35 bg-[#121F33]/95",
    iconBg: "bg-[#20BFD5]/15 text-[#20BFD5]",
    Icon: Info,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = variantStyles[toast.variant];
          const Icon = cfg.Icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl ${cfg.border}`}
            >
              <div className={`mt-0.5 rounded-xl p-1.5 ${cfg.iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 text-sm">
                <p className="font-semibold text-[#F1F5FA]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#A7B5C9]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-[#A7B5C9] hover:bg-[#172840] hover:text-[#F1F5FA]"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
