import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sortBy = searchParams.get("sort") ?? "return_percent";
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 100);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orderColumn = sortBy === "pnl" ? "pnl" : "return_percent";

  const { data, error } = await supabase
    .from("leaderboard_rankings")
    .select("*")
    .order(orderColumn, { ascending: false })
    .limit(limit);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Add rank numbers
  const ranked = (data ?? []).map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  return NextResponse.json(ranked);
}
