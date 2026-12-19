import type { ReactNode } from "react";

export function HomeSection({ children }: { children: ReactNode }) {
  return <section className="space-y-4">{children}</section>;
}

export function HomeTitle({ children }: { children: string }) {
  return <h1 className="font-heading text-3xl font-semibold tracking-tight">{children}</h1>;
}

export function HomeBody({ children }: { children: string }) {
  return <p className="text-muted-foreground">{children}</p>;
}
