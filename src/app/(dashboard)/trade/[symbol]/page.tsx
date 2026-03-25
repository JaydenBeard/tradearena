import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent, formatCompactNumber } from "@/lib/utils";
import { PriceChart } from "@/components/charts/price-chart";
import { OrderForm } from "@/components/trading/order-form";
import { refreshPricesIfStale } from "@/lib/market-data/refresh";

export const dynamic = "force-dynamic";

export default async function TradePage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  const upperSymbol = symbol.toUpperCase();

  refreshPricesIfStale().catch(() => {});

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get market data
  const { data: quote } = await supabase
    .from("market_data_cache")
    .select("*")
    .eq("symbol", upperSymbol)
    .single();

  if (!quote) notFound();

  // Get user's active portfolios for the order form
  const { data: portfolios } = await supabase
    .from("portfolios")
    .select("id, name, play_mode, cash_balance")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  const price = Number(quote.price);
  const change = Number(quote.change ?? 0);
  const changePct = Number(quote.change_percent ?? 0);
  const isPositive = changePct >= 0;

  return (
    <div className="space-y-4">
      {/* Symbol header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono">{upperSymbol}</h1>
            <Badge variant="outline">{quote.asset_type}</Badge>
          </div>
          {quote.name && (
            <p className="text-sm text-muted-foreground">{quote.name}</p>
          )}
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold font-mono">
            {formatCurrency(price, quote.asset_type === "crypto" && price < 1 ? 6 : 2)}
          </div>
          <div className={`text-sm font-mono ${isPositive ? "text-green-500" : "text-red-500"}`}>
            {isPositive ? "+" : ""}{formatCurrency(change)} ({formatPercent(changePct)})
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Chart */}
        <Card>
          <CardContent className="p-2">
            <div className="h-[400px]">
              <PriceChart
                symbol={upperSymbol}
                currentPrice={price}
                changePercent={changePct}
              />
            </div>
          </CardContent>
        </Card>

        {/* Order form */}
        <div className="space-y-4">
          {portfolios && portfolios.length > 0 ? (
            <OrderForm
              symbol={upperSymbol}
              assetType={quote.asset_type}
              currentPrice={price}
              portfolioId={portfolios[0].id}
            />
          ) : (
            <Card>
              <CardContent className="py-6 text-center text-sm text-muted-foreground">
                Create a portfolio first to start trading.
              </CardContent>
            </Card>
          )}

          {/* Quick stats */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Market Data</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {quote.open && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Open</span>
                  <span className="font-mono">{formatCurrency(Number(quote.open))}</span>
                </div>
              )}
              {quote.high && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">High</span>
                  <span className="font-mono">{formatCurrency(Number(quote.high))}</span>
                </div>
              )}
              {quote.low && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Low</span>
                  <span className="font-mono">{formatCurrency(Number(quote.low))}</span>
                </div>
              )}
              {quote.volume && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Volume</span>
                  <span className="font-mono">{formatCompactNumber(Number(quote.volume))}</span>
                </div>
              )}
              {quote.market_cap && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Market Cap</span>
                  <span className="font-mono">{formatCompactNumber(Number(quote.market_cap))}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
