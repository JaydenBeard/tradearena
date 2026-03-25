import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: portfolios }, { data: marketData }] = await Promise.all([
    supabase
      .from("portfolios")
      .select("id, name, play_mode, starting_balance, cash_balance")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("market_data_cache")
      .select("symbol, name, price, change_percent, asset_type")
      .in("symbol", ["BTC", "ETH", "AAPL", "TSLA", "NVDA", "SPY"])
      .order("symbol"),
  ]);

  return (
    <DashboardContent
      marketData={marketData ?? []}
      portfolios={portfolios ?? []}
    />
  );
}
