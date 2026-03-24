import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { portfolio_id, symbol, asset_type, side, order_type, quantity, limit_price, stop_price } = body;

  // Validate required fields
  if (!portfolio_id || !symbol || !asset_type || !side || !order_type || !quantity) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (quantity <= 0) {
    return NextResponse.json({ error: "Quantity must be positive" }, { status: 400 });
  }

  // Verify portfolio belongs to user
  const { data: portfolio } = await supabase
    .from("portfolios")
    .select("id, user_id")
    .eq("id", portfolio_id)
    .eq("user_id", user.id)
    .single();

  if (!portfolio) {
    return NextResponse.json({ error: "Portfolio not found" }, { status: 404 });
  }

  // Insert the order
  const { data: order, error: insertError } = await supabase
    .from("orders")
    .insert({
      portfolio_id,
      user_id: user.id,
      symbol: symbol.toUpperCase(),
      asset_type,
      side,
      order_type,
      quantity,
      limit_price: limit_price ?? null,
      stop_price: stop_price ?? null,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // For market orders, execute immediately
  if (order_type === "market") {
    const { data: result, error: execError } = await supabase.rpc("execute_order", {
      p_order_id: order.id,
    });

    if (execError) {
      return NextResponse.json({ error: execError.message, order }, { status: 500 });
    }

    return NextResponse.json({ order, execution: result });
  }

  // For limit/stop orders, they sit until triggered by price updates
  return NextResponse.json({ order, execution: null }, { status: 201 });
}
