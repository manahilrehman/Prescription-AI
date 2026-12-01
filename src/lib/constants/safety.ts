export const MEDICAL_SAFETY_NOTICE =
  "AI-generated prescription information may contain errors. Always verify medicine names, dosage, and timing with your original prescription and consult your doctor or pharmacist if anything is unclear.";

export const GENERIC_SUBSTITUTION_NOTICE =
  "Informational comparison only. Do not change or substitute prescribed medications on your own. Always confirm generic alternatives, bioequivalence, and pricing with a qualified doctor or licensed pharmacist.";

export const UNCLEAR_TEXT_FALLBACK =
  "Unable to identify this information clearly. Please verify it with a qualified healthcare professional.";

export const PRICE_UNAVAILABLE_MESSAGE =
  "Verified price information is currently unavailable.";

export const SCAN_STAGES = [
  {
    id: 1,
    title: "Validating & storing image",
    description: "Uploading prescription photo to private encrypted storage.",
  },
  {
    id: 2,
    title: "Sending to Gemini Vision",
    description: "Analyzing handwritten medicine lines via server-side AI service.",
  },
  {
    id: 3,
    title: "Validating structured extraction",
    description: "Checking schema integrity and flagging uncertain or unreadable fields.",
  },
  {
    id: 4,
    title: "Saving for verification",
    description: "Persisting extracted fields in PostgreSQL for manual review.",
  },
];
