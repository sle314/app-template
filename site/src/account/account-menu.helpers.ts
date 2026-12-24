import { SIGN_IN_FAILED, withoutSignInError } from "@/account/sign-in-error-notice.helpers";

/** Where Google's sign-in comes back to: this page as it is, any old sign-in error dropped,
 * and the same page marked as failed when it doesn't work out. */
export function signInUrls(href: string): { callbackURL: string; errorCallbackURL: string } {
  const callbackURL = withoutSignInError(href);
  const failed = new URL(callbackURL, href);
  failed.searchParams.set(SIGN_IN_FAILED, "1");
  return { callbackURL, errorCallbackURL: `${failed.pathname}${failed.search}${failed.hash}` };
}

/** Throws Better Auth's answered error, so a refusal (wrong address, too many tries) is handled
 * like a network failure. */
export function throwIfRefused({ error }: { error: { message?: string; status: number } | null }) {
  if (error) throw new Error(error.message ?? String(error.status));
}
