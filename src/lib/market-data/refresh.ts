import { createAdminClient } from "@/lib/supabase/admin";
import { fetchYahooQuotes } from "./yahoo";
import { fetchBinanceQuotes } from "./binance";

// Refresh prices if they're older than 5 minutes
export async function refreshPricesIfStale() {
  const supabase = createAdminClient();

  // Check staleness
  const { data: newest } = await supabase
    .from("market_data_cache")
    .select("updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  if (newest) {
    const age = Date.now() - new Date(newest.updated_at).getTime();
    if (age < 5 * 60 * 1000) return; // Fresh enough
  }

  // Fetch all symbols
  const { data: cached } = await supabase
    .from("market_data_cache")
    .select("symbol, asset_type");

  if (!cached || cached.length === 0) return;

  const cryptoSymbols = cached.filter((s) => s.asset_type === "crypto").map((s) => s.symbol);
  const stockSymbols = cached.filter((s) => s.asset_type !== "crypto").map((s) => s.symbol);

  const [binanceQuotes, yahooQuotes] = await Promise.all([
    fetchBinanceQuotes(cryptoSymbols),
    fetchYahooQuotes(stockSymbols),
  ]);

  const allQuotes = [...binanceQuotes, ...yahooQuotes];

  for (const quote of allQuotes) {
    if (!quote.price || quote.price <= 0) continue;

    await supabase
      .from("market_data_cache")
      .update({
        price: quote.price,
        change: quote.change ?? null,
        change_percent: quote.change_percent ?? null,
        high: quote.high ?? null,
        low: quote.low ?? null,
        open: quote.open ?? null,
        previous_close: quote.previous_close ?? null,
        volume: quote.volume ?? null,
        market_cap: quote.market_cap ?? null,
        source: quote.source,
        updated_at: new Date().toISOString(),
      })
      .eq("symbol", quote.symbol);

    // Update positions too
    await supabase
      .from("positions")
      .update({ current_price: quote.price })
      .eq("symbol", quote.symbol);
  }
}
