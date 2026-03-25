import type { QuoteData } from "./types";

// Yahoo Finance v8 chart API — free, no key needed
// Fetches one symbol at a time via the chart endpoint
export async function fetchYahooQuotes(symbols: string[]): Promise<QuoteData[]> {
  if (symbols.length === 0) return [];

  const results: QuoteData[] = [];

  // Fetch in parallel, max 5 concurrent
  const batches: string[][] = [];
  for (let i = 0; i < symbols.length; i += 5) {
    batches.push(symbols.slice(i, i + 5));
  }

  for (const batch of batches) {
    const quotes = await Promise.all(
      batch.map((symbol) => fetchSingleQuote(symbol))
    );
    results.push(...quotes.filter((q): q is QuoteData => q !== null));
  }

  return results;
}

async function fetchSingleQuote(symbol: string): Promise<QuoteData | null> {
  try {
    const url = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;

    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta || !meta.regularMarketPrice) return null;

    const prevClose = meta.chartPreviousClose ?? meta.previousClose ?? 0;
    const price = meta.regularMarketPrice;
    const change = prevClose ? price - prevClose : 0;
    const changePct = prevClose ? (change / prevClose) * 100 : 0;

    return {
      symbol: meta.symbol ?? symbol,
      name: meta.shortName ?? meta.longName ?? undefined,
      asset_type: categorizeInstrument(meta.instrumentType, meta.exchangeName),
      price,
      change: Math.round(change * 100) / 100,
      change_percent: Math.round(changePct * 100) / 100,
      high: meta.regularMarketDayHigh ?? undefined,
      low: meta.regularMarketDayLow ?? undefined,
      open: meta.regularMarketOpen ?? undefined,
      previous_close: prevClose || undefined,
      volume: meta.regularMarketVolume ?? undefined,
      source: "yahoo",
    };
  } catch {
    return null;
  }
}

function categorizeInstrument(instrumentType?: string, exchange?: string): QuoteData["asset_type"] {
  if (instrumentType === "CRYPTOCURRENCY") return "crypto";
  if (instrumentType === "ETF") return "etf";
  if (instrumentType === "CURRENCY" || instrumentType === "FOREX") return "forex";
  if (instrumentType === "FUTURE" || instrumentType === "COMMODITY") return "commodity";
  return "stock";
}
