import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency } from "@/lib/utils";

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Get user's portfolio IDs
  const { data: portfolios } = await supabase
    .from("portfolios")
    .select("id, name")
    .eq("user_id", user.id);

  const portfolioIds = portfolios?.map((p) => p.id) ?? [];

  // Fetch trades
  const { data: trades } = portfolioIds.length > 0
    ? await supabase
        .from("trades")
        .select("*")
        .in("portfolio_id", portfolioIds)
        .order("executed_at", { ascending: false })
        .limit(50)
    : { data: [] };

  // Fetch transactions
  const { data: transactions } = portfolioIds.length > 0
    ? await supabase
        .from("transactions")
        .select("*")
        .in("portfolio_id", portfolioIds)
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">History</h1>

      <Tabs defaultValue="trades">
        <TabsList>
          <TabsTrigger value="trades">Trades</TabsTrigger>
          <TabsTrigger value="transactions">All Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="trades">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trade History</CardTitle>
            </CardHeader>
            <CardContent>
              {!trades || trades.length === 0 ? (
                <p className="text-sm text-muted-foreground">No trades yet. Place your first order!</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="pb-2 text-left font-medium">Date</th>
                        <th className="pb-2 text-left font-medium">Symbol</th>
                        <th className="pb-2 text-left font-medium">Side</th>
                        <th className="pb-2 text-right font-medium">Qty</th>
                        <th className="pb-2 text-right font-medium">Price</th>
                        <th className="pb-2 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.map((trade) => (
                        <tr key={trade.id} className="border-b border-border/50">
                          <td className="py-2 text-xs text-muted-foreground">
                            {new Date(trade.executed_at).toLocaleString()}
                          </td>
                          <td className="py-2 font-mono font-bold">{trade.symbol}</td>
                          <td className="py-2">
                            <Badge
                              className={trade.side === "buy" ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}
                            >
                              {trade.side}
                            </Badge>
                          </td>
                          <td className="py-2 text-right font-mono">{Number(trade.quantity)}</td>
                          <td className="py-2 text-right font-mono">{formatCurrency(Number(trade.price))}</td>
                          <td className="py-2 text-right font-mono">{formatCurrency(Number(trade.total_value))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Transaction Ledger</CardTitle>
            </CardHeader>
            <CardContent>
              {!transactions || transactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                <div className="space-y-2">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between rounded-md border border-border/50 p-3">
                      <div>
                        <p className="text-sm">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(tx.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono text-sm font-bold ${Number(tx.amount) >= 0 ? "text-green-500" : "text-red-500"}`}>
                          {Number(tx.amount) >= 0 ? "+" : ""}{formatCurrency(Number(tx.amount))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Bal: {formatCurrency(Number(tx.balance_after))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
