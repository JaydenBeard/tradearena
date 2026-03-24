import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PLAY_MODES } from "@/lib/trading/constants";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("portfolios")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { name, play_mode, starting_balance: customBalance } = body;

  if (!play_mode || !["easy", "normal"].includes(play_mode)) {
    return NextResponse.json({ error: "Invalid play mode" }, { status: 400 });
  }

  let startingBalance: number;

  if (play_mode === "easy") {
    startingBalance = customBalance ?? PLAY_MODES.easy.defaultBalance;
    if (startingBalance < PLAY_MODES.easy.minBalance || startingBalance > PLAY_MODES.easy.maxBalance) {
      return NextResponse.json({ error: "Balance must be between $10,000 and $1,000,000" }, { status: 400 });
    }
  } else {
    // Normal mode: balance determined by subscription tier
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", user.id)
      .single();

    const tier = (profile?.subscription_tier ?? "free") as keyof typeof PLAY_MODES.normal.tiers;
    startingBalance = PLAY_MODES.normal.tiers[tier].balance;
  }

  const { data, error } = await supabase
    .from("portfolios")
    .insert({
      user_id: user.id,
      name: name || "My Portfolio",
      play_mode,
      starting_balance: startingBalance,
      cash_balance: startingBalance,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Create initial transaction ledger entry
  await supabase.from("transactions").insert({
    portfolio_id: data.id,
    type: "deposit",
    description: `Initial deposit — ${play_mode} mode`,
    amount: startingBalance,
    balance_after: startingBalance,
  });

  return NextResponse.json(data, { status: 201 });
}
