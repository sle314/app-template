import { useEffect, useSyncExternalStore } from "react";
import { applyTheme, chosenTheme, paintChosenTheme, subscribeToTheme } from "@/layout/theme";
import { nextTheme } from "@/layout/theme-toggle.helpers";

export function useThemeToggle() {
  const current = useSyncExternalStore(subscribeToTheme, chosenTheme, () => "system" as const);
  // Covers a page where the head script didn't run (blocked, or failed before painting).
  useEffect(paintChosenTheme, []);
  return { current, toggle: () => applyTheme(nextTheme(current)) };
}
