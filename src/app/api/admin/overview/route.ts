import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  requireAuthenticatedUser,
} from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (auth.profile?.role !== "admin") {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SECRET_KEY is not configured on the server. Add it in environment variables to view admin analytics.",
      },
      { status: 503 }
    );
  }

  const [
    profilesRes,
    prescriptionsRes,
    medicinesCountRes,
    activitiesRes,
    catalogCountRes,
  ] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, full_name, email, role, created_at")
      .order("created_at", { ascending: false }),
    adminClient
      .from("prescriptions")
      .select(
        "id, user_id, title, doctor_name, extraction_status, verification_status, created_at, prescription_medicines(id)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    adminClient
      .from("prescription_medicines")
      .select("id", { count: "exact", head: true }),
    adminClient
      .from("activity_logs")
      .select("id, user_id, prescription_id, activity_type, description, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    adminClient
      .from("medicine_catalog")
      .select("id", { count: "exact", head: true }),
  ]);

  if (profilesRes.error) {
    return NextResponse.json(
      { error: `Failed to load users: ${profilesRes.error.message}` },
      { status: 500 }
    );
  }

  const profiles = profilesRes.data ?? [];
  const prescriptions = prescriptionsRes.data ?? [];
  const activities = activitiesRes.data ?? [];

  const profileMap = new Map(
    profiles.map((p) => [
      p.id,
      {
        name: p.full_name?.trim() || p.email || "User",
        email: p.email || "",
        role: p.role,
      },
    ])
  );

  // Per-user counts and latest activity
  const rxCountByUser = new Map<string, number>();
  const lastActivityByUser = new Map<string, string>();
  const lastActivityTimeByUser = new Map<string, string>();

  for (const rx of prescriptions) {
    rxCountByUser.set(rx.user_id, (rxCountByUser.get(rx.user_id) ?? 0) + 1);
  }

  for (const act of activities) {
    if (!lastActivityByUser.has(act.user_id)) {
      lastActivityByUser.set(act.user_id, act.description || act.activity_type);
      lastActivityTimeByUser.set(act.user_id, act.created_at);
    }
  }

  const users = profiles.map((p) => ({
    id: p.id,
    full_name: p.full_name?.trim() || "—",
    email: p.email || "—",
    role: p.role,
    created_at: p.created_at,
    prescription_count: rxCountByUser.get(p.id) ?? 0,
    last_activity: lastActivityByUser.get(p.id) ?? "No activity yet",
    last_activity_at: lastActivityTimeByUser.get(p.id) ?? null,
  }));

  const enrichedPrescriptions = prescriptions.map((rx) => {
    const owner = profileMap.get(rx.user_id);
    return {
      id: rx.id,
      title: rx.title,
      doctor_name: rx.doctor_name,
      owner_name: owner?.name ?? "Unknown User",
      owner_email: owner?.email ?? "—",
      medicine_count: Array.isArray(rx.prescription_medicines)
        ? rx.prescription_medicines.length
        : 0,
      extraction_status: rx.extraction_status,
      verification_status: rx.verification_status,
      created_at: rx.created_at,
    };
  });

  const enrichedActivities = activities.map((act) => {
    const owner = profileMap.get(act.user_id);
    return {
      id: act.id,
      user_name: owner?.name ?? "Unknown User",
      user_email: owner?.email ?? "—",
      activity_type: act.activity_type,
      description: act.description,
      created_at: act.created_at,
    };
  });

  const verifiedCount = prescriptions.filter(
    (rx) => rx.verification_status === "verified"
  ).length;
  const completedCount = prescriptions.filter(
    (rx) => rx.extraction_status === "completed"
  ).length;
  const failedCount = prescriptions.filter(
    (rx) => rx.extraction_status === "failed"
  ).length;

  return NextResponse.json({
    stats: {
      totalUsers: profiles.length,
      adminCount: profiles.filter((p) => p.role === "admin").length,
      totalPrescriptions: prescriptions.length,
      totalMedicinesExtracted: medicinesCountRes.count ?? 0,
      totalActivities: activities.length,
      verifiedPrescriptions: verifiedCount,
      completedScans: completedCount,
      failedScans: failedCount,
      catalogCount: catalogCountRes.count ?? 0,
    },
    users,
    prescriptions: enrichedPrescriptions,
    activities: enrichedActivities,
  });
}
