/** The marker the sign-in adds to the address Better Auth sends a failed sign-in back to,
 * beside Better Auth's own `error` and Google's `error_description`. */
export const SIGN_IN_FAILED = "signInFailed";
const SIGN_IN_ERROR_KEYS = [SIGN_IN_FAILED, "error", "error_description"];

/** The address within this site: path, query and hash. */
export const addressOf = (url: URL) => `${url.pathname}${url.search}${url.hash}`;

/** Whether the address says a sign-in just failed or was cancelled. Only the app's own marker
 * counts: a bare `error` could come from anywhere. */
export function signInFailed(search: string): boolean {
  return new URLSearchParams(search).has(SIGN_IN_FAILED);
}

/** The address without the sign-in error, the rest of its query and its hash kept. */
export function withoutSignInError(href: string): string {
  const url = new URL(href);
  for (const key of SIGN_IN_ERROR_KEYS) url.searchParams.delete(key);
  return addressOf(url);
}

/** What went wrong in this page itself, before leaving for Google or while signing out. */
export type AccountProblem = "signInStartFailed" | "signOutFailed";

/** The notice to show: this page's own problem first, else a failure the address carries. */
export function noticeOf(
  problem: AccountProblem | null,
  search: string,
): AccountProblem | "signInFailed" | null {
  return problem ?? (signInFailed(search) ? "signInFailed" : null);
}
