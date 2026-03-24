export const PLAY_MODES = {
  easy: {
    label: "Easy Mode",
    description: "Practice freely. Pick your starting balance. Can reset anytime. Not ranked on leaderboards.",
    defaultBalance: 100000,
    minBalance: 10000,
    maxBalance: 1000000,
  },
  normal: {
    label: "Normal Mode",
    description: "Compete on leaderboards. Balance based on your plan tier.",
    tiers: {
      free: { balance: 50000, label: "Free — $50,000" },
      pro: { balance: 100000, label: "Pro — $100,000" },
      premium: { balance: 500000, label: "Premium — $500,000" },
    },
  },
} as const;

export type PlayMode = "easy" | "normal";
export type SubscriptionTier = "free" | "pro" | "premium";
export type AssetType = "stock" | "etf" | "crypto" | "option" | "forex" | "commodity";
export type OrderType = "market" | "limit" | "stop" | "stop_limit";
export type OrderSide = "buy" | "sell";
export type OrderStatus = "pending" | "open" | "partially_filled" | "filled" | "cancelled" | "expired";
