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
      { error: "Administrator privileges required." },
      { status: 403 }
    );
  }

  const adminClient = createAdminSupabaseClient();
  const db = adminClient ?? auth.supabase;

  const [sourcesRes, runsRes, countRes] = await Promise.all([
    db
      .from("medicine_data_sources")
      .select("*")
      .order("created_at", { ascending: false }),
    db
      .from("medicine_import_runs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10),
    db
      .from("medicine_catalog")
      .select("id", { count: "exact", head: true }),
  ]);

  if (sourcesRes.error || runsRes.error || countRes.error) {
    return NextResponse.json(
      {
        error:
          sourcesRes.error?.message ||
          runsRes.error?.message ||
          countRes.error?.message ||
          "Failed to load import status.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    catalogCount: countRes.count ?? 0,
    sources: sourcesRes.data ?? [],
    importRuns: runsRes.data ?? [],
  });
}
