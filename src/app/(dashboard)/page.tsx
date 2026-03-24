import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent } from "@/lib/utils";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Fetch user's portfolios
  const { data: portfolios } = await supabase
    .from("portfolios")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  // Fetch some market data for the ticker
  const { data: marketData } = await supabase
    .from("market_data_cache")
    .select("symbol, name, price, change_percent, asset_type")
    .in("symbol", ["BTC", "ETH", "AAPL", "TSLA", "NVDA", "SPY"])
    .order("symbol");

  const hasPortfolios = portfolios && portfolios.length > 0;

  return (
    <div className="space-y-6">
      {/* Market Ticker */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {marketData?.map((item) => (
          <Link key={item.symbol} href={`/trade/${item.symbol}`}>
            <Card className="min-w-[140px] cursor-pointer transition-colors hover:bg-accent/50">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold">
                    {item.symbol}
                  </span>
                  <Badge
                    variant={
                      Number(item.change_percent) >= 0
                        ? "default"
                        : "destructive"
                    }
                    className="text-xs"
                  >
                    {formatPercent(Number(item.change_percent))}
                  </Badge>
                </div>
                <div className="mt-1 text-lg font-semibold">
                  {formatCurrency(Number(item.price), item.asset_type === "crypto" && Number(item.price) < 1 ? 4 : 2)}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Portfolio section */}
      {hasPortfolios ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Portfolios</h2>
            <Link
              href="/portfolio?new=true"
              className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              <Plus className="h-4 w-4" />
              New Portfolio
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((portfolio) => (
              <Link
                key={portfolio.id}
                href={`/portfolio/${portfolio.id}`}
              >
                <Card className="cursor-pointer transition-colors hover:bg-accent/50">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {portfolio.name}
                      </CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {portfolio.play_mode === "easy"
                          ? "Easy"
                          : "Normal"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatCurrency(Number(portfolio.cash_balance))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Started with{" "}
                      {formatCurrency(Number(portfolio.starting_balance))}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <h3 className="text-lg font-semibold">Welcome to TradeArena!</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first portfolio to start paper trading.
            </p>
            <Link
              href="/portfolio?new=true"
              className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/80"
            >
              <Plus className="h-4 w-4" />
              Create Portfolio
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
