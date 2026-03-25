import type { QuoteData } from "./types";

// Map our symbols to CoinGecko IDs
const COINGECKO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  DOGE: "dogecoin",
  ADA: "cardano",
};

// CoinGecko free API — no key needed, works from Vercel
export async function fetchBinanceQuotes(symbols: string[]): Promise<QuoteData[]> {
  const cryptoSymbols = symbols.filter((s) => s in COINGECKO_IDS);
  if (cryptoSymbols.length === 0) return [];

  const ids = cryptoSymbols.map((s) => COINGECKO_IDS[s]).join(",");

  try {
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return [];

    const data: Record<string, Record<string, number>> = await res.json();

    return cryptoSymbols
      .map((symbol): QuoteData | null => {
        const geckoId = COINGECKO_IDS[symbol];
        const coin = data[geckoId];
        if (!coin || !coin.usd) return null;

        return {
          symbol,
          asset_type: "crypto",
          price: coin.usd,
          change_percent: coin.usd_24h_change ? Math.round(coin.usd_24h_change * 100) / 100 : undefined,
          volume: coin.usd_24h_vol ? Math.round(coin.usd_24h_vol) : undefined,
          market_cap: coin.usd_market_cap ? Math.round(coin.usd_market_cap) : undefined,
          source: "binance", // Keep source name for consistency
        };
      })
      .filter((q): q is QuoteData => q !== null);
  } catch {
    return [];
  }
}
