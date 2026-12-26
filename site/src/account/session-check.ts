import { AUTH_BASE_PATH, SESSION_PATH } from "@/account/auth-paths";
import { signedInStore } from "@/account/signed-in-store";
import { errorMessage } from "@/shared/error-message";
import { type FetchedJson, fetchJson } from "@/shared/fetch-json";

/** How long the check may take before it is given up, until the next page load. */
const CHECK_TIMEOUT_MS = 10_000;

/** Asks the server once per page load whether the session the hint points to is still there,
 * so the header learns of one that ended early (a deleted cookie, a changed secret); the
 * server clears the stale hint as it answers. It extends nothing: a session ends 30 days
 * after sign-in. A failure leaves the page as the hint said. */
export function createSessionCheck(
  readSession: () => Promise<FetchedJson>,
  publish: (signedIn: boolean) => void,
) {
  let asked = false;
  return async (hinted: boolean): Promise<void> => {
    if (!hinted || asked) return;
    asked = true;
    const session = await readSession();
    if (session.ok) publish(session.json !== null);
    else if (session.failed === "network")
      console.warn("session_check_failed", { error: errorMessage(session.error) });
    else console.warn("session_check_failed", { status: session.status });
  };
}

export const checkSession = createSessionCheck(
  () =>
    fetchJson(`${AUTH_BASE_PATH}${SESSION_PATH}`, {
      cache: "no-store",
      timeoutMs: CHECK_TIMEOUT_MS,
    }),
  signedInStore.publish,
);
