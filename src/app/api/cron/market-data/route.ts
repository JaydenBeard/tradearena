import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchYahooQuotes } from "@/lib/market-data/yahoo";
import { fetchBinanceQuotes } from "@/lib/market-data/binance";
import type { QuoteData } from "@/lib/market-data/types";

export const maxDuration = 30;

export async function GET(request: Request) {
  // Verify cron secret in production
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Get all symbols we need to update
  const { data: cachedSymbols } = await supabase
    .from("market_data_cache")
    .select("symbol, asset_type");

  if (!cachedSymbols || cachedSymbols.length === 0) {
    return NextResponse.json({ message: "No symbols to update" });
  }

  const cryptoSymbols = cachedSymbols.filter((s) => s.asset_type === "crypto").map((s) => s.symbol);
  const stockSymbols = cachedSymbols.filter((s) => s.asset_type !== "crypto").map((s) => s.symbol);

  // Fetch from both sources in parallel
  const [binanceQuotes, yahooQuotes] = await Promise.all([
    fetchBinanceQuotes(cryptoSymbols),
    fetchYahooQuotes(stockSymbols),
  ]);

  const allQuotes: QuoteData[] = [...binanceQuotes, ...yahooQuotes];

  // Upsert to database
  let updated = 0;
  for (const quote of allQuotes) {
    if (!quote.price || quote.price <= 0) continue;

    const { error } = await supabase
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

    if (!error) updated++;
  }

  // Also update current_price on all open positions
  for (const quote of allQuotes) {
    if (!quote.price || quote.price <= 0) continue;
    await supabase
      .from("positions")
      .update({ current_price: quote.price })
      .eq("symbol", quote.symbol);
  }

  return NextResponse.json({
    message: `Updated ${updated}/${allQuotes.length} quotes`,
    sources: {
      binance: binanceQuotes.length,
      yahoo: yahooQuotes.length,
    },
  });
}
