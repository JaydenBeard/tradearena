"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { X } from "lucide-react";

interface Order {
  id: string;
  symbol: string;
  asset_type: string;
  side: string;
  order_type: string;
  quantity: string;
  limit_price: string | null;
  stop_price: string | null;
  filled_quantity: string;
  filled_price: string | null;
  status: string;
  created_at: string;
  filled_at: string | null;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-500",
  open: "bg-blue-500/10 text-blue-500",
  filled: "bg-green-500/10 text-green-500",
  cancelled: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadOrders() {
    const res = await fetch("/api/orders");
    if (res.ok) setOrders(await res.json());
    setLoading(false);
  }

  useEffect(() => { loadOrders(); }, []);

  async function cancelOrder(id: string) {
    const res = await fetch(`/api/orders/${id}`, { method: "PATCH" });
    if (res.ok) {
      toast.success("Order cancelled");
      loadOrders();
    } else {
      toast.error("Failed to cancel order");
    }
  }

  const openOrders = orders.filter((o) => ["pending", "open"].includes(o.status));
  const filledOrders = orders.filter((o) => o.status === "filled");
  const otherOrders = orders.filter((o) => ["cancelled", "expired"].includes(o.status));

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Orders</h1>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Orders</h1>

      {/* Open orders */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Open Orders ({openOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {openOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open orders</p>
          ) : (
            <div className="space-y-2">
              {openOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold uppercase ${order.side === "buy" ? "text-green-500" : "text-red-500"}`}>
                      {order.side}
                    </span>
                    <span className="font-mono font-bold">{order.symbol}</span>
                    <span className="text-sm text-muted-foreground">
                      {Number(order.quantity)} × {order.order_type.replace("_", "-")}
                    </span>
                    {order.limit_price && (
                      <span className="text-xs text-muted-foreground">
                        @ {formatCurrency(Number(order.limit_price))}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={statusColors[order.status]}>{order.status}</Badge>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => cancelOrder(order.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filled orders */}
      {filledOrders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filled ({filledOrders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {filledOrders.slice(0, 20).map((order) => (
                <div key={order.id} className="flex items-center justify-between rounded-md border border-border/50 p-3">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold uppercase ${order.side === "buy" ? "text-green-500" : "text-red-500"}`}>
                      {order.side}
                    </span>
                    <span className="font-mono font-bold">{order.symbol}</span>
                    <span className="text-sm text-muted-foreground">
                      {Number(order.filled_quantity)} @ {formatCurrency(Number(order.filled_price ?? 0))}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(order.filled_at ?? order.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cancelled/expired */}
      {otherOrders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cancelled / Expired ({otherOrders.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {otherOrders.slice(0, 10).map((order) => (
                <div key={order.id} className="flex items-center justify-between rounded-md border border-border/50 p-3 opacity-60">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase text-muted-foreground">{order.side}</span>
                    <span className="font-mono">{order.symbol}</span>
                    <span className="text-sm text-muted-foreground">{Number(order.quantity)} × {order.order_type}</span>
                  </div>
                  <Badge className={statusColors[order.status]}>{order.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
