import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/shared/ui/button";

export function AccountRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>;
}

/** `pending` keeps the button's room while hiding it from sight, pointer and screen readers. */
export function AccountButton({
  pending = false,
  ...props
}: Omit<ComponentProps<typeof Button>, "className"> & { pending?: boolean }) {
  return (
    <Button
      variant="outline"
      focusableWhenDisabled
      className={pending ? "invisible" : undefined}
      {...props}
    />
  );
}
