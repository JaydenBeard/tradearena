"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ViewMode = "pro-terminal" | "clean-modern" | "chart-dominant";

interface ViewModeContextValue {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

const ViewModeContext = createContext<ViewModeContextValue>({
  viewMode: "clean-modern",
  setViewMode: () => {},
});

export function ViewModeProvider({
  children,
  initialViewMode,
}: {
  children: React.ReactNode;
  initialViewMode?: string;
}) {
  const [viewMode, setViewModeState] = useState<ViewMode>(
    (initialViewMode as ViewMode) ?? "clean-modern"
  );

  function setViewMode(mode: ViewMode) {
    setViewModeState(mode);
    localStorage.setItem("tradearena-view-mode", mode);

    // Also persist to database (fire and forget)
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase
          .from("profiles")
          .update({ preferred_view_mode: mode })
          .eq("id", user.id)
          .then(() => {});
      }
    });
  }

  useEffect(() => {
    const stored = localStorage.getItem("tradearena-view-mode") as ViewMode | null;
    if (stored && ["pro-terminal", "clean-modern", "chart-dominant"].includes(stored)) {
      setViewModeState(stored);
    }
  }, []);

  return (
    <ViewModeContext value={{ viewMode, setViewMode }}>
      {children}
    </ViewModeContext>
  );
}

export function useViewMode() {
  return useContext(ViewModeContext);
}
