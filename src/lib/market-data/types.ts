export interface QuoteData {
  symbol: string;
  name?: string;
  asset_type: "stock" | "etf" | "crypto" | "forex" | "commodity";
  price: number;
  change?: number;
  change_percent?: number;
  high?: number;
  low?: number;
  open?: number;
  previous_close?: number;
  volume?: number;
  market_cap?: number;
  source: "alpaca" | "binance" | "yahoo" | "seed";
}
