"use client";

import { useViewMode } from "@/providers/view-mode-provider";
import { cn } from "@/lib/utils";
import { LayoutGrid, Monitor, BarChart3 } from "lucide-react";

const modes = [
  { value: "pro-terminal" as const, label: "Pro", icon: Monitor },
  { value: "clean-modern" as const, label: "Clean", icon: LayoutGrid },
  { value: "chart-dominant" as const, label: "Chart", icon: BarChart3 },
];

export function ViewModeSwitcher() {
  const { viewMode, setViewMode } = useViewMode();

  return (
    <div className="flex items-center gap-0.5 rounded-md border border-border bg-muted/50 p-0.5">
      {modes.map((mode) => (
        <button
          key={mode.value}
          onClick={() => setViewMode(mode.value)}
          className={cn(
            "flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium transition-colors",
            viewMode === mode.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
          title={mode.label}
        >
          <mode.icon className="h-3 w-3" />
          <span className="hidden sm:inline">{mode.label}</span>
        </button>
      ))}
    </div>
  );
}
