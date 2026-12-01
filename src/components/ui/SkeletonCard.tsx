"use client";

import React from "react";

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse rounded-2xl border border-[#24364D] bg-[#121F33] p-5 shadow-sm">
      <div className="h-4 w-1/3 rounded-lg bg-[#172840]" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={`h-3 rounded-lg bg-[#0D1628] ${
              idx === lines - 1 ? "w-2/3" : "w-full"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
