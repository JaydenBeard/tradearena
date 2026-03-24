import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy } from "lucide-react";

export default function LeaderboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="h-6 w-6 text-yellow-500" />
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <Badge variant="outline">Coming in Phase 2</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top Traders</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The leaderboard will show top performers in Normal Mode. Rankings
            update daily based on portfolio performance.
          </p>
          <div className="mt-4 space-y-2 opacity-40">
            {[1, 2, 3, 4, 5].map((rank) => (
              <div
                key={rank}
                className="flex items-center justify-between rounded-md border border-border/50 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center font-mono font-bold text-muted-foreground">
                    #{rank}
                  </span>
                  <div className="h-7 w-7 rounded-full bg-muted" />
                  <div className="h-4 w-24 rounded bg-muted" />
                </div>
                <div className="h-4 w-16 rounded bg-muted" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
