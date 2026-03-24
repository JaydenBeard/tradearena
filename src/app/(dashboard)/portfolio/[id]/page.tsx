import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent } from "@/lib/utils";

export default async function PortfolioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: portfolio } = await supabase
    .from("portfolios")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!portfolio) notFound();

  // Fetch positions for this portfolio
  const { data: positions } = await supabase
    .from("positions")
    .select("*")
    .eq("portfolio_id", id)
    .order("opened_at", { ascending: false });

  const cashBalance = Number(portfolio.cash_balance);
  const startingBalance = Number(portfolio.starting_balance);

  // Calculate total portfolio value (cash + positions)
  const positionsValue = (positions ?? []).reduce((sum, pos) => {
    const price = Number(pos.current_price ?? pos.avg_cost_basis);
    return sum + price * Number(pos.quantity);
  }, 0);

  const totalValue = cashBalance + positionsValue;
  const totalPnL = totalValue - startingBalance;
  const totalPnLPercent = (totalPnL / startingBalance) * 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{portfolio.name}</h1>
        <Badge variant="outline">
          {portfolio.play_mode === "easy" ? "Easy Mode" : "Normal Mode"}
        </Badge>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total P&L
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalPnL >= 0 ? "text-green-500" : "text-red-500"}`}>
              {formatCurrency(totalPnL)}
            </div>
            <p className={`text-sm ${totalPnL >= 0 ? "text-green-500" : "text-red-500"}`}>
              {formatPercent(totalPnLPercent)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Cash Balance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(cashBalance)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Positions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{positions?.length ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Positions table */}
      {positions && positions.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Open Positions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-left font-medium">Symbol</th>
                    <th className="pb-2 text-right font-medium">Qty</th>
                    <th className="pb-2 text-right font-medium">Avg Cost</th>
                    <th className="pb-2 text-right font-medium">Price</th>
                    <th className="pb-2 text-right font-medium">Value</th>
                    <th className="pb-2 text-right font-medium">P&L</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => {
                    const qty = Number(pos.quantity);
                    const avgCost = Number(pos.avg_cost_basis);
                    const price = Number(pos.current_price ?? avgCost);
                    const value = price * qty;
                    const pnl = (price - avgCost) * qty;
                    const pnlPct = ((price - avgCost) / avgCost) * 100;

                    return (
                      <tr key={pos.id} className="border-b border-border/50">
                        <td className="py-2">
                          <span className="font-mono font-bold">{pos.symbol}</span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {pos.asset_type}
                          </span>
                        </td>
                        <td className="py-2 text-right font-mono">{qty}</td>
                        <td className="py-2 text-right font-mono">
                          {formatCurrency(avgCost)}
                        </td>
                        <td className="py-2 text-right font-mono">
                          {formatCurrency(price)}
                        </td>
                        <td className="py-2 text-right font-mono">
                          {formatCurrency(value)}
                        </td>
                        <td className={`py-2 text-right font-mono ${pnl >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {formatCurrency(pnl)} ({formatPercent(pnlPct)})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No open positions. Search for a stock or crypto to start trading!
          </CardContent>
        </Card>
      )}
    </div>
  );
}
