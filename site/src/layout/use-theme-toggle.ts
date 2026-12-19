import { useSyncExternalStore } from "react";
import { applyTheme, storedTheme, subscribeToTheme } from "@/layout/theme";
import { nextTheme } from "@/layout/theme-toggle.helpers";

export function useThemeToggle() {
  const current = useSyncExternalStore(subscribeToTheme, storedTheme, () => "system" as const);
  return { current, toggle: () => applyTheme(nextTheme(current)) };
}
