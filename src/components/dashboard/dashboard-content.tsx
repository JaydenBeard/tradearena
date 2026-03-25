"use client";

import Link from "next/link";
import { useViewMode } from "@/providers/view-mode-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Plus } from "lucide-react";

interface MarketItem {
  symbol: string;
  name: string;
  price: string;
  change_percent: string;
  asset_type: string;
}

interface Portfolio {
  id: string;
  name: string;
  play_mode: string;
  starting_balance: string;
  cash_balance: string;
}

interface DashboardContentProps {
  marketData: MarketItem[];
  portfolios: Portfolio[];
}

export function DashboardContent({ marketData, portfolios }: DashboardContentProps) {
  const { viewMode } = useViewMode();
  const hasPortfolios = portfolios.length > 0;

  // Pro Terminal: dense 2-column, market ticker on left, portfolios on right
  if (viewMode === "pro-terminal") {
    return (
      <div className="grid gap-3 lg:grid-cols-[280px_1fr] h-full">
        {/* Left: Market data column */}
        <div className="space-y-1 overflow-y-auto">
          <div className="sticky top-0 bg-background pb-1">
            <span className="text-xs font-medium uppercase text-muted-foreground">Watchlist</span>
          </div>
          {marketData.map((item) => (
            <Link key={item.symbol} href={`/trade/${item.symbol}`}>
              <div className="flex items-center justify-between rounded px-2 py-1.5 text-sm hover:bg-accent/50 font-mono">
                <span className="font-bold">{item.symbol}</span>
                <span>{formatCurrency(Number(item.price), item.asset_type === "crypto" && Number(item.price) < 1 ? 4 : 2)}</span>
                <span className={`text-xs ${Number(item.change_percent) >= 0 ? "text-green-500" : "text-red-500"}`}>
                  {formatPercent(Number(item.change_percent))}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Right: Portfolios */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase text-muted-foreground">Portfolios</span>
            <Link href="/portfolio?new=true" className="text-xs text-primary hover:underline">+ New</Link>
          </div>
          {hasPortfolios ? (
            <div className="space-y-2">
              {portfolios.map((portfolio) => (
                <Link key={portfolio.id} href={`/portfolio/${portfolio.id}`}>
                  <div className="flex items-center justify-between rounded border border-border/50 px-3 py-2 text-sm hover:bg-accent/50">
                    <div>
                      <span className="font-medium">{portfolio.name}</span>
                      <Badge variant="outline" className="ml-2 text-[10px]">
                        {portfolio.play_mode === "easy" ? "E" : "N"}
                      </Badge>
                    </div>
                    <span className="font-mono font-bold">{formatCurrency(Number(portfolio.cash_balance))}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </div>
      </div>
    );
  }

  // Chart Dominant: big market overview, compact portfolios below
  if (viewMode === "chart-dominant") {
    return (
      <div className="space-y-4">
        {/* Large market cards */}
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {marketData.map((item) => {
            const pct = Number(item.change_percent);
            return (
              <Link key={item.symbol} href={`/trade/${item.symbol}`}>
                <div className={`rounded-lg border p-3 text-center transition-colors hover:bg-accent/50 ${pct >= 0 ? "border-green-500/20" : "border-red-500/20"}`}>
                  <div className="font-mono text-sm font-bold">{item.symbol}</div>
                  <div className="mt-1 text-xl font-bold font-mono">
                    {formatCurrency(Number(item.price), item.asset_type === "crypto" && Number(item.price) < 1 ? 4 : 2)}
                  </div>
                  <div className={`mt-0.5 text-sm font-mono ${pct >= 0 ? "text-green-500" : "text-red-500"}`}>
                    {formatPercent(pct)}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Compact portfolio strip */}
        {hasPortfolios ? (
          <div className="flex items-center gap-3 overflow-x-auto">
            {portfolios.map((portfolio) => (
              <Link key={portfolio.id} href={`/portfolio/${portfolio.id}`}>
                <div className="flex items-center gap-2 rounded-md border border-border/50 px-3 py-2 text-sm hover:bg-accent/50 whitespace-nowrap">
                  <span className="font-medium">{portfolio.name}</span>
                  <span className="font-mono font-bold">{formatCurrency(Number(portfolio.cash_balance))}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {portfolio.play_mode === "easy" ? "Easy" : "Normal"}
                  </Badge>
                </div>
              </Link>
            ))}
            <Link href="/portfolio?new=true" className="text-xs text-primary hover:underline whitespace-nowrap">+ New</Link>
          </div>
        ) : (
          <EmptyState />
        )}
      </div>
    );
  }

  // Clean Modern (default): spacious cards
  return (
    <div className="space-y-6">
      <div className="flex gap-3 overflow-x-auto pb-2">
        {marketData.map((item) => (
          <Link key={item.symbol} href={`/trade/${item.symbol}`}>
            <Card className="min-w-[140px] cursor-pointer transition-colors hover:bg-accent/50">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold">{item.symbol}</span>
                  <Badge
                    variant={Number(item.change_percent) >= 0 ? "default" : "destructive"}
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
              <Link key={portfolio.id} href={`/portfolio/${portfolio.id}`}>
                <Card className="cursor-pointer transition-colors hover:bg-accent/50">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{portfolio.name}</CardTitle>
                      <Badge variant="outline" className="text-xs">
                        {portfolio.play_mode === "easy" ? "Easy" : "Normal"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(Number(portfolio.cash_balance))}</div>
                    <p className="text-xs text-muted-foreground">
                      Started with {formatCurrency(Number(portfolio.starting_balance))}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}

function EmptyState() {
  return (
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
  );
}
