import type { ComponentProps } from "react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/utils";

/** `pending` keeps the button's room while hiding it from sight, pointer and screen readers. */
export function AccountButton({
  pending = false,
  ...props
}: Omit<ComponentProps<typeof Button>, "className"> & { pending?: boolean }) {
  return (
    <Button
      variant="outline"
      focusableWhenDisabled
      className={cn(
        // Wraps instead of running off a phone at a large browser font.
        "h-auto min-h-8 shrink py-1 text-center whitespace-normal",
        pending && "invisible",
      )}
      {...props}
    />
  );
}
