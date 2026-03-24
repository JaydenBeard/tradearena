"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { UserPlus, UserMinus } from "lucide-react";

interface ProfileData {
  id: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

interface PortfolioStats {
  portfolio_id: string;
  portfolio_name: string;
  total_value: string;
  pnl: string;
  return_percent: string;
  starting_balance: string;
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stats, setStats] = useState<PortfolioStats[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      setIsOwnProfile(user?.id === userId);

      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, display_name, bio, avatar_url, created_at")
        .eq("id", userId)
        .single();

      setProfile(profileData);

      // Fetch their Normal Mode portfolios from leaderboard view
      const { data: portfolioStats } = await supabase
        .from("leaderboard_rankings")
        .select("portfolio_id, portfolio_name, total_value, pnl, return_percent, starting_balance")
        .eq("user_id", userId);

      setStats(portfolioStats ?? []);

      // Check if following
      if (user && user.id !== userId) {
        const res = await fetch(`/api/follows?user_id=${userId}`);
        if (res.ok) {
          const data = await res.json();
          setIsFollowing(data.is_following);
        }
      }

      setLoading(false);
    }
    load();
  }, [userId]);

  async function handleFollow() {
    setFollowLoading(true);
    if (isFollowing) {
      const res = await fetch("/api/follows", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ following_id: userId }),
      });
      if (res.ok) {
        setIsFollowing(false);
        toast.success("Unfollowed");
      }
    } else {
      const res = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ following_id: userId }),
      });
      if (res.ok) {
        setIsFollowing(true);
        toast.success("Following!");
      }
    }
    setFollowLoading(false);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Trader not found.
      </div>
    );
  }

  const initials = profile.display_name
    ? profile.display_name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  const bestPortfolio = stats.length > 0
    ? stats.reduce((best, s) => Number(s.return_percent) > Number(best.return_percent) ? s : best, stats[0])
    : null;

  return (
    <div className="max-w-2xl space-y-6">
      {/* Profile header */}
      <Card>
        <CardContent className="flex items-center gap-4 pt-6">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{profile.display_name ?? "Anonymous Trader"}</h1>
            {profile.bio && (
              <p className="text-sm text-muted-foreground">{profile.bio}</p>
            )}
            <p className="text-xs text-muted-foreground">
              Joined {new Date(profile.created_at).toLocaleDateString()}
            </p>
          </div>
          {!isOwnProfile && (
            <Button
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followLoading}
            >
              {isFollowing ? (
                <>
                  <UserMinus className="mr-1 h-4 w-4" />
                  Unfollow
                </>
              ) : (
                <>
                  <UserPlus className="mr-1 h-4 w-4" />
                  Follow
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Performance stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Performance (Normal Mode)</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No Normal Mode portfolios yet.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.map((s) => {
                const pnl = Number(s.pnl);
                const returnPct = Number(s.return_percent);
                return (
                  <div key={s.portfolio_id} className="flex items-center justify-between rounded-md border border-border/50 p-3">
                    <div>
                      <p className="text-sm font-medium">{s.portfolio_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Started with {formatCurrency(Number(s.starting_balance))}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold">
                        {formatCurrency(Number(s.total_value))}
                      </p>
                      <p className={`font-mono text-xs ${pnl >= 0 ? "text-green-500" : "text-red-500"}`}>
                        {formatCurrency(pnl)} ({formatPercent(returnPct)})
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
