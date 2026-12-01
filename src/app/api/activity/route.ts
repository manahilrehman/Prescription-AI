import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(
    50,
    Math.max(1, Number(searchParams.get("limit") || "12") || 12)
  );

  const { data, error } = await auth.supabase
    .from("activity_logs")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch activity logs: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ activities: data ?? [] });
}
