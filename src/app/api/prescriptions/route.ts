import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "all";
  const from = searchParams.get("from")?.trim() || "";
  const to = searchParams.get("to")?.trim() || "";
  const sort = searchParams.get("sort")?.trim() || "newest";
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number(searchParams.get("pageSize") || "10") || 10)
  );

  let query = auth.supabase
    .from("prescriptions")
    .select("*, prescription_medicines(*)", { count: "exact" })
    .eq("user_id", auth.user.id);

  if (search) {
    const safeSearch = search.replace(/[%_,]/g, "");
    query = query.or(
      `title.ilike.%${safeSearch}%,doctor_name.ilike.%${safeSearch}%,clinic_name.ilike.%${safeSearch}%`
    );
  }

  if (status !== "all") {
    query = query.eq("verification_status", status);
  }

  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
    query = query.gte("created_at", `${from}T00:00:00Z`);
  }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    query = query.lte("created_at", `${to}T23:59:59Z`);
  }

  if (sort === "oldest") {
    query = query.order("created_at", { ascending: true });
  } else if (sort === "title") {
    query = query.order("title", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const fromIdx = (page - 1) * pageSize;
  const toIdx = fromIdx + pageSize - 1;
  query = query.range(fromIdx, toIdx);

  const { data, count, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: `Failed to fetch prescriptions: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    prescriptions: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
  });
}
