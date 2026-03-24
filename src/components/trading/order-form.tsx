"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import type { OrderType, OrderSide } from "@/lib/trading/constants";

interface OrderFormProps {
  symbol: string;
  assetType: string;
  currentPrice: number;
  portfolioId: string;
}

export function OrderForm({ symbol, assetType, currentPrice, portfolioId }: OrderFormProps) {
  const router = useRouter();
  const [side, setSide] = useState<OrderSide>("buy");
  const [orderType, setOrderType] = useState<OrderType>("market");
  const [quantity, setQuantity] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [stopPrice, setStopPrice] = useState("");
  const [loading, setLoading] = useState(false);

  const qty = Number(quantity) || 0;
  const estimatedTotal = qty * (orderType === "market" ? currentPrice : Number(limitPrice) || currentPrice);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (qty <= 0) {
      toast.error("Enter a valid quantity");
      return;
    }

    setLoading(true);

    const body: Record<string, unknown> = {
      portfolio_id: portfolioId,
      symbol,
      asset_type: assetType,
      side,
      order_type: orderType,
      quantity: qty,
    };

    if (orderType === "limit" || orderType === "stop_limit") {
      body.limit_price = Number(limitPrice);
    }
    if (orderType === "stop" || orderType === "stop_limit") {
      body.stop_price = Number(stopPrice);
    }

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const result = await res.json();

    if (!res.ok) {
      toast.error(result.error || "Order failed");
      setLoading(false);
      return;
    }

    if (result.execution?.success) {
      toast.success(
        `${side === "buy" ? "Bought" : "Sold"} ${qty} ${symbol} @ ${formatCurrency(Number(result.execution.filled_price))}`
      );
    } else if (orderType !== "market") {
      toast.success(`${orderType.replace("_", "-")} order placed for ${qty} ${symbol}`);
    } else {
      toast.error(result.execution?.error || "Order execution failed");
    }

    setQuantity("");
    setLoading(false);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          Trade {symbol}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Buy / Sell toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSide("buy")}
              className={`rounded-md py-2 text-sm font-bold transition-colors ${
                side === "buy"
                  ? "bg-green-600 text-white"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              BUY
            </button>
            <button
              type="button"
              onClick={() => setSide("sell")}
              className={`rounded-md py-2 text-sm font-bold transition-colors ${
                side === "sell"
                  ? "bg-red-600 text-white"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              SELL
            </button>
          </div>

          {/* Order type */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Order Type</Label>
            <Select value={orderType} onValueChange={(v) => setOrderType(v as OrderType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="market">Market</SelectItem>
                <SelectItem value="limit">Limit</SelectItem>
                <SelectItem value="stop">Stop</SelectItem>
                <SelectItem value="stop_limit">Stop Limit</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Quantity */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Quantity</Label>
            <Input
              type="number"
              step="any"
              min="0"
              placeholder="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          {/* Limit price */}
          {(orderType === "limit" || orderType === "stop_limit") && (
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Limit Price</Label>
              <Input
                type="number"
                step="any"
                min="0"
                placeholder={currentPrice.toString()}
                value={limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
              />
            </div>
          )}

          {/* Stop price */}
          {(orderType === "stop" || orderType === "stop_limit") && (
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Stop Price</Label>
              <Input
                type="number"
                step="any"
                min="0"
                placeholder={currentPrice.toString()}
                value={stopPrice}
                onChange={(e) => setStopPrice(e.target.value)}
              />
            </div>
          )}

          {/* Estimated total */}
          <div className="flex justify-between rounded-md bg-muted/50 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Est. Total</span>
            <span className="font-mono font-bold">{formatCurrency(estimatedTotal)}</span>
          </div>

          <Button
            type="submit"
            disabled={loading || qty <= 0}
            className={`w-full ${
              side === "buy"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {loading
              ? "Placing order..."
              : `${side === "buy" ? "Buy" : "Sell"} ${symbol}`}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Market price: {formatCurrency(currentPrice)}
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
