import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";

export function SignInNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-destructive/40 bg-destructive/10 py-0.5 pl-2.5">
      {children}
    </div>
  );
}

export function NoticeText({ children }: { children: string }) {
  return <span className="text-sm">{children}</span>;
}

export function DismissNoticeButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon-xs" aria-label={label} onClick={onClick}>
      <X aria-hidden="true" />
    </Button>
  );
}

/** Stays mounted, empty when there is nothing to say, so screen readers announce the notice.
 * Shown, it takes a row of its own under the header's; empty, it takes no room in it. */
export function NoticeRegion({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div role="status" className={shown ? "flex basis-full justify-end" : "absolute"}>
      {children}
    </div>
  );
}
