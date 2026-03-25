import type { QuoteData } from "./types";

// Yahoo Finance v8 API — free, no key needed, returns real-time-ish quotes
export async function fetchYahooQuotes(symbols: string[]): Promise<QuoteData[]> {
  if (symbols.length === 0) return [];

  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbols.join(",")}&fields=regularMarketPrice,regularMarketChange,regularMarketChangePercent,regularMarketVolume,regularMarketOpen,regularMarketDayHigh,regularMarketDayLow,regularMarketPreviousClose,marketCap,shortName`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "TradeArena/1.0" },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return [];

    const data = await res.json();
    const results = data?.quoteResponse?.result ?? [];

    return results.map((q: Record<string, unknown>): QuoteData => ({
      symbol: q.symbol as string,
      name: q.shortName as string | undefined,
      asset_type: categorizeYahooSymbol(q.quoteType as string),
      price: q.regularMarketPrice as number,
      change: q.regularMarketChange as number | undefined,
      change_percent: q.regularMarketChangePercent as number | undefined,
      high: q.regularMarketDayHigh as number | undefined,
      low: q.regularMarketDayLow as number | undefined,
      open: q.regularMarketOpen as number | undefined,
      previous_close: q.regularMarketPreviousClose as number | undefined,
      volume: q.regularMarketVolume as number | undefined,
      market_cap: q.marketCap as number | undefined,
      source: "yahoo",
    }));
  } catch {
    return [];
  }
}

function categorizeYahooSymbol(quoteType: string): QuoteData["asset_type"] {
  switch (quoteType) {
    case "CRYPTOCURRENCY": return "crypto";
    case "ETF": return "etf";
    case "CURRENCY": return "forex";
    case "FUTURE":
    case "COMMODITY": return "commodity";
    default: return "stock";
  }
}
