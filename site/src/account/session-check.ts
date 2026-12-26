import { AUTH_BASE_PATH, SESSION_PATH } from "@/account/auth-paths";
import { signedInStore } from "@/account/signed-in-store";
import { errorMessage } from "@/shared/error-message";

/** How long the check may take before it is given up, until the next page load. */
const CHECK_TIMEOUT_MS = 10_000;

/** Asks the server once per page load whether the session the hint points to is still there,
 * so the header learns of one that ended early (a deleted cookie, a changed secret); the
 * server clears the stale hint as it answers. It extends nothing: a session ends 30 days
 * after sign-in. A failure leaves the page as the hint said. */
export function createSessionCheck(
  readSession: (signal: AbortSignal) => Promise<Response>,
  publish: (signedIn: boolean) => void,
) {
  let asked = false;
  return async (hinted: boolean): Promise<void> => {
    if (!hinted || asked) return;
    asked = true;
    try {
      const response = await readSession(AbortSignal.timeout(CHECK_TIMEOUT_MS));
      if (!response.ok) {
        console.warn("session_check_failed", { status: response.status });
        return;
      }
      publish((await response.json()) !== null);
    } catch (error) {
      console.warn("session_check_failed", { error: errorMessage(error) });
    }
  };
}

export const checkSession = createSessionCheck(
  (signal) => fetch(`${AUTH_BASE_PATH}${SESSION_PATH}`, { cache: "no-store", signal }),
  signedInStore.publish,
);
