import {
  type AccountProblem,
  noticeOf,
  withoutSignInError,
} from "@/account/sign-in-error-notice.helpers";
import { type ExternalStore, useStore } from "@/shared/use-store";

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
const addressSearch: ExternalStore<string> = {
  subscribe,
  getSnapshot: () => window.location.search,
  getServerSnapshot: () => "",
};

/** Shown for the page's own problem, or while the address carries the sign-in failure marker;
 * dismissing drops the marker from the address, so a reload doesn't bring the notice back. */
export function useSignInErrorNotice(problem: AccountProblem | null, onDismissed: () => void) {
  const notice = noticeOf(problem, useStore(addressSearch));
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
