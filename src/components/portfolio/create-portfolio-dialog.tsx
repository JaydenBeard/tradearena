"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { PLAY_MODES, type PlayMode } from "@/lib/trading/constants";
import { formatCurrency } from "@/lib/utils";

interface CreatePortfolioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionTier?: string;
}

export function CreatePortfolioDialog({
  open,
  onOpenChange,
  subscriptionTier = "free",
}: CreatePortfolioDialogProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [playMode, setPlayMode] = useState<PlayMode>("easy");
  const [balance, setBalance] = useState<number>(PLAY_MODES.easy.defaultBalance);
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    setLoading(true);
    const res = await fetch("/api/portfolios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name || "My Portfolio",
        play_mode: playMode,
        starting_balance: playMode === "easy" ? balance : undefined,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      toast.error(err.error || "Failed to create portfolio");
      setLoading(false);
      return;
    }

    const portfolio = await res.json();
    toast.success("Portfolio created!");
    onOpenChange(false);
    router.push(`/portfolio/${portfolio.id}`);
    router.refresh();
  }

  const tier = subscriptionTier as keyof typeof PLAY_MODES.normal.tiers;
  const normalBalance = PLAY_MODES.normal.tiers[tier]?.balance ?? 50000;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Portfolio</DialogTitle>
          <DialogDescription>
            Choose a play mode and start trading
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="portfolio-name">Portfolio Name</Label>
            <Input
              id="portfolio-name"
              placeholder="My Portfolio"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Play Mode</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPlayMode("easy")}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  playMode === "easy"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-muted-foreground/25"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">Easy Mode</span>
                  <Badge variant="outline" className="text-xs">
                    Practice
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pick your balance. Can reset. Not ranked.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setPlayMode("normal")}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  playMode === "normal"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-muted-foreground/25"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">Normal Mode</span>
                  <Badge variant="outline" className="text-xs">
                    Ranked
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatCurrency(normalBalance)} balance. Leaderboard eligible.
                </p>
              </button>
            </div>
          </div>

          {playMode === "easy" && (
            <div className="space-y-2">
              <Label htmlFor="balance">Starting Balance</Label>
              <Input
                id="balance"
                type="number"
                min={PLAY_MODES.easy.minBalance}
                max={PLAY_MODES.easy.maxBalance}
                step={10000}
                value={balance}
                onChange={(e) => setBalance(Number(e.target.value))}
              />
              <p className="text-xs text-muted-foreground">
                {formatCurrency(PLAY_MODES.easy.minBalance)} — {formatCurrency(PLAY_MODES.easy.maxBalance)}
              </p>
            </div>
          )}

          <Button onClick={handleCreate} disabled={loading} className="w-full">
            {loading
              ? "Creating..."
              : `Create with ${formatCurrency(playMode === "easy" ? balance : normalBalance)}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
