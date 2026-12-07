/**
 * DIGITAL PRESCRIPTION RESULTS PAGE (/dashboard/results/[id])
 * Loads the extracted medicines, verification controls, and cheaper generic alerts via ResultsView.tsx.
 */

import React, { Suspense } from "react";
import { ResultsView } from "@/components/dashboard/ResultsView";

async function ResultLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResultsView prescriptionId={id} />;
}

export default function PrescriptionResultDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#080E1B] p-8 text-center text-sm text-[#A7B5C9]">
          Loading digital prescription results...
        </div>
      }
    >
      <ResultLoader params={params} />
    </Suspense>
  );
}
