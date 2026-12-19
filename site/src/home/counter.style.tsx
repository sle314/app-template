import type { ReactNode } from "react";

export function CounterRow({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-3">{children}</div>;
}

export function CounterText({ children }: { children: string }) {
  return <span className="text-sm text-muted-foreground tabular-nums">{children}</span>;
}
