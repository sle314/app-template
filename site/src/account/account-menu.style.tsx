import type { ComponentProps } from "react";
import { Button } from "@/shared/ui/button";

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
