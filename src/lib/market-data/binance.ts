import type { QuoteData } from "./types";

// Map our crypto symbols to Binance pairs
const CRYPTO_PAIRS: Record<string, string> = {
  BTC: "BTCUSDT",
  ETH: "ETHUSDT",
  SOL: "SOLUSDT",
  DOGE: "DOGEUSDT",
  ADA: "ADAUSDT",
};

// Binance public API — free, no key needed
export async function fetchBinanceQuotes(symbols: string[]): Promise<QuoteData[]> {
  const cryptoSymbols = symbols.filter((s) => s in CRYPTO_PAIRS);
  if (cryptoSymbols.length === 0) return [];

  const pairs = cryptoSymbols.map((s) => CRYPTO_PAIRS[s]);

  try {
    // Fetch 24hr ticker for all pairs at once
    const url = `https://api.binance.com/api/v3/ticker/24hr?symbols=${JSON.stringify(pairs)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return [];

    const data: Array<Record<string, string>> = await res.json();

    return data.map((ticker): QuoteData => {
      // Reverse lookup symbol from pair
      const symbol = Object.entries(CRYPTO_PAIRS).find(([, pair]) => pair === ticker.symbol)?.[0] ?? ticker.symbol;

      return {
        symbol,
        asset_type: "crypto",
        price: parseFloat(ticker.lastPrice),
        change: parseFloat(ticker.priceChange),
        change_percent: parseFloat(ticker.priceChangePercent),
        high: parseFloat(ticker.highPrice),
        low: parseFloat(ticker.lowPrice),
        open: parseFloat(ticker.openPrice),
        previous_close: parseFloat(ticker.prevClosePrice),
        volume: Math.round(parseFloat(ticker.quoteVolume)),
        source: "binance",
      };
    });
  } catch {
    return [];
  }
}
