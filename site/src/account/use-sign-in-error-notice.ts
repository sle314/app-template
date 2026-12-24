import { useSyncExternalStore } from "react";
import {
  type AccountProblem,
  noticeOf,
  withoutSignInError,
} from "@/account/sign-in-error-notice.helpers";

const dismissals = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  dismissals.add(onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    dismissals.delete(onChange);
  };
}

// Read from the address rather than useSearchParams, which would stop every page with the
// header from being prerendered.
const searchNow = () => window.location.search;
const searchOnServer = () => "";

/** Shown for the page's own problem, or while the address carries the sign-in failure marker;
 * dismissing drops the marker from the address, so a reload doesn't bring the notice back. */
export function useSignInErrorNotice(problem: AccountProblem | null, onDismissed: () => void) {
  const notice = noticeOf(problem, useSyncExternalStore(subscribe, searchNow, searchOnServer));
  return {
    notice,
    shown: notice !== null,
    dismiss: () => {
      window.history.replaceState(null, "", withoutSignInError(window.location.href));
      for (const onChange of dismissals) onChange();
      onDismissed();
    },
  };
}
