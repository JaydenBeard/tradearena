"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Trophy, Medal } from "lucide-react";

interface LeaderboardEntry {
  rank: number;
  portfolio_id: string;
  user_id: string;
  display_name: string | null;
  portfolio_name: string;
  starting_balance: string;
  total_value: string;
  pnl: string;
  return_percent: string;
}

const rankColors: Record<number, string> = {
  1: "text-yellow-500",
  2: "text-gray-400",
  3: "text-amber-600",
};

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"return_percent" | "pnl">("return_percent");

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch(`/api/leaderboard?sort=${sortBy}`);
      if (res.ok) setEntries(await res.json());
      setLoading(false);
    }
    load();
  }, [sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="h-6 w-6 text-yellow-500" />
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <Badge variant="outline">Normal Mode Only</Badge>
      </div>

      <Tabs defaultValue="return_percent" onValueChange={(v) => setSortBy(v as "return_percent" | "pnl")}>
        <TabsList>
          <TabsTrigger value="return_percent">% Return</TabsTrigger>
          <TabsTrigger value="pnl">P&L ($)</TabsTrigger>
        </TabsList>

        <TabsContent value={sortBy}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Top Traders — {sortBy === "return_percent" ? "By Return %" : "By Profit/Loss"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              ) : entries.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-muted-foreground">No Normal Mode portfolios yet.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Create a Normal Mode portfolio to appear on the leaderboard!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {entries.map((entry) => {
                    const pnl = Number(entry.pnl);
                    const returnPct = Number(entry.return_percent);
                    const initials = entry.display_name
                      ? entry.display_name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
                      : "??";

                    return (
                      <Link
                        key={entry.portfolio_id}
                        href={`/profile/${entry.user_id}`}
                        className="flex items-center justify-between rounded-md border border-border/50 p-3 transition-colors hover:bg-accent/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-8 text-center font-mono text-lg font-bold ${rankColors[entry.rank] ?? "text-muted-foreground"}`}>
                            {entry.rank <= 3 ? (
                              <Medal className={`mx-auto h-5 w-5 ${rankColors[entry.rank]}`} />
                            ) : (
                              `#${entry.rank}`
                            )}
                          </span>
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">
                              {entry.display_name ?? "Anonymous"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {entry.portfolio_name}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-mono text-sm font-bold ${pnl >= 0 ? "text-green-500" : "text-red-500"}`}>
                            {sortBy === "return_percent"
                              ? formatPercent(returnPct)
                              : formatCurrency(pnl)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(Number(entry.total_value))} total
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
