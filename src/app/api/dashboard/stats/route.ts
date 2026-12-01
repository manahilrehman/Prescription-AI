import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [totalRes, verifiedRes, needsReviewRes, recentRes] = await Promise.all([
    auth.supabase
      .from("prescriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id),
    auth.supabase
      .from("prescriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id)
      .eq("verification_status", "verified"),
    auth.supabase
      .from("prescriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id)
      .in("verification_status", ["unverified", "needs_review"]),
    auth.supabase
      .from("prescriptions")
      .select("*, prescription_medicines(id, extracted_name, confirmed_medicine_name, user_verified)")
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (
    totalRes.error ||
    verifiedRes.error ||
    needsReviewRes.error ||
    recentRes.error
  ) {
    return NextResponse.json(
      {
        error:
          totalRes.error?.message ||
          verifiedRes.error?.message ||
          needsReviewRes.error?.message ||
          recentRes.error?.message ||
          "Failed to load dashboard statistics.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    stats: {
      totalPrescriptions: totalRes.count ?? 0,
      verifiedPrescriptions: verifiedRes.count ?? 0,
      needsReviewPrescriptions: needsReviewRes.count ?? 0,
      recentPrescriptions: recentRes.data ?? [],
    },
  });
}
