"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Plus, X, Search } from "lucide-react";

interface Watchlist {
  id: string;
  name: string;
  symbols: string[];
}

interface QuoteData {
  symbol: string;
  name: string;
  asset_type: string;
  price: string;
  change_percent: string;
}

export default function WatchlistPage() {
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [quotes, setQuotes] = useState<Record<string, QuoteData>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<QuoteData[]>([]);

  async function loadWatchlists() {
    const res = await fetch("/api/watchlist");
    if (res.ok) {
      const data = await res.json();
      setWatchlists(data);

      // Fetch quotes for all watched symbols
      const allSymbols = data.flatMap((w: Watchlist) => w.symbols);
      if (allSymbols.length > 0) {
        const uniqueSymbols = [...new Set(allSymbols)] as string[];
        const quoteRes = await fetch(`/api/market-data/search?q=`);
        // Fetch individual quotes
        const quoteMap: Record<string, QuoteData> = {};
        for (const sym of uniqueSymbols) {
          const r = await fetch(`/api/market-data/search?q=${sym}`);
          if (r.ok) {
            const results = await r.json();
            const match = results.find((q: QuoteData) => q.symbol === sym);
            if (match) quoteMap[sym] = match;
          }
        }
        setQuotes(quoteMap);
      }
    }
    setLoading(false);
  }

  useEffect(() => { loadWatchlists(); }, []);

  async function createWatchlist() {
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "My Watchlist" }),
    });
    if (res.ok) {
      toast.success("Watchlist created");
      loadWatchlists();
    }
  }

  async function addSymbol(watchlistId: string, symbol: string) {
    const wl = watchlists.find((w) => w.id === watchlistId);
    if (!wl || wl.symbols.includes(symbol)) return;

    const res = await fetch("/api/watchlist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: watchlistId, symbols: [...wl.symbols, symbol] }),
    });
    if (res.ok) {
      setSearchQuery("");
      setSearchResults([]);
      loadWatchlists();
    }
  }

  async function removeSymbol(watchlistId: string, symbol: string) {
    const wl = watchlists.find((w) => w.id === watchlistId);
    if (!wl) return;

    const res = await fetch("/api/watchlist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: watchlistId, symbols: wl.symbols.filter((s) => s !== symbol) }),
    });
    if (res.ok) loadWatchlists();
  }

  async function handleSearch(query: string) {
    setSearchQuery(query);
    if (query.length < 1) { setSearchResults([]); return; }

    const res = await fetch(`/api/market-data/search?q=${encodeURIComponent(query)}`);
    if (res.ok) setSearchResults(await res.json());
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Watchlist</h1>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const activeWatchlist = watchlists[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Watchlist</h1>
        {watchlists.length === 0 && (
          <Button onClick={createWatchlist}>
            <Plus className="mr-1 h-4 w-4" />
            Create Watchlist
          </Button>
        )}
      </div>

      {activeWatchlist ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">{activeWatchlist.name}</CardTitle>
              {/* Search to add symbols */}
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Add symbol..."
                  className="h-8 pl-8 text-sm"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
                {searchResults.length > 0 && (
                  <div className="absolute top-full z-50 mt-1 w-full rounded-md border border-border bg-popover p-1 shadow-lg">
                    {searchResults.slice(0, 5).map((result) => (
                      <button
                        key={result.symbol}
                        className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                        onClick={() => addSymbol(activeWatchlist.id, result.symbol)}
                      >
                        <div>
                          <span className="font-mono font-bold">{result.symbol}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{result.name}</span>
                        </div>
                        <span className="text-xs">{formatCurrency(Number(result.price))}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {activeWatchlist.symbols.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Your watchlist is empty. Search above to add symbols.
              </p>
            ) : (
              <div className="space-y-1">
                {activeWatchlist.symbols.map((symbol) => {
                  const quote = quotes[symbol];
                  return (
                    <div key={symbol} className="flex items-center justify-between rounded-md p-2 hover:bg-accent/50">
                      <Link href={`/trade/${symbol}`} className="flex flex-1 items-center gap-3">
                        <span className="font-mono font-bold">{symbol}</span>
                        {quote && (
                          <>
                            <span className="text-sm text-muted-foreground">{quote.name}</span>
                            <Badge variant="outline" className="text-xs">{quote.asset_type}</Badge>
                          </>
                        )}
                      </Link>
                      <div className="flex items-center gap-3">
                        {quote && (
                          <>
                            <span className="font-mono text-sm">
                              {formatCurrency(Number(quote.price))}
                            </span>
                            <span className={`font-mono text-xs ${Number(quote.change_percent) >= 0 ? "text-green-500" : "text-red-500"}`}>
                              {formatPercent(Number(quote.change_percent))}
                            </span>
                          </>
                        )}
                        <button
                          onClick={() => removeSymbol(activeWatchlist.id, symbol)}
                          className="rounded-sm p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Create a watchlist to track your favorite stocks and crypto.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
