import Link from "next/link";
import { TrendingUp, BarChart3, Trophy, Shield } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Nav */}
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <span className="text-lg font-bold">TradeArena</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-20">
        <div className="max-w-2xl text-center">
          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
            Practice Trading.
            <br />
            <span className="text-primary">Zero Risk.</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Trade stocks, crypto, ETFs, and more with virtual money and real
            market data. Build your skills, test strategies, and compete on the
            leaderboard.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex h-10 items-center rounded-lg bg-primary px-5 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Start Trading Free
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg border border-border px-5 font-medium hover:bg-accent"
            >
              Sign In
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="mt-20 grid max-w-4xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BarChart3,
              title: "Real Market Data",
              description: "Live prices from NYSE, NASDAQ, and crypto exchanges",
            },
            {
              icon: TrendingUp,
              title: "Full Simulation",
              description: "Market, limit, stop orders. Short selling & margin",
            },
            {
              icon: Trophy,
              title: "Compete",
              description: "Leaderboards, public profiles, and performance tracking",
            },
            {
              icon: Shield,
              title: "Zero Risk",
              description: "Practice with virtual money. Learn before you invest",
            },
          ].map((feature) => (
            <div key={feature.title} className="rounded-lg border border-border p-4">
              <feature.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-2 font-semibold">{feature.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-4 text-center text-sm text-muted-foreground">
        TradeArena — Paper trading with real market data
      </footer>
    </div>
  );
}
