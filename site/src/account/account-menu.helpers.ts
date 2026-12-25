import { SIGN_IN_FAILED, withoutSignInError } from "@/account/sign-in-error-notice.helpers";

/** Better Auth's sign-in cookie holds both return addresses, encrypted: about 650 bytes plus 4 per
 * character of this one, so this keeps it well under browsers' 4 KB cap. */
const MAX_CALLBACK_LENGTH = 700;

const addressOf = (url: URL) => `${url.pathname}${url.search}${url.hash}`;

/** Where Google's sign-in comes back to: this page as it is, any old sign-in error dropped,
 * and the same page marked as failed when it doesn't work out. An address too long for Better
 * Auth's cookie comes back to its path alone. */
export function signInUrls(href: string): { callbackURL: string; errorCallbackURL: string } {
  const page = new URL(withoutSignInError(href), href);
  const address = addressOf(page);
  const callbackURL = address.length > MAX_CALLBACK_LENGTH ? page.pathname : address;
  const failed = new URL(callbackURL, href);
  failed.searchParams.set(SIGN_IN_FAILED, "1");
  return { callbackURL, errorCallbackURL: addressOf(failed) };
}

/** Throws Better Auth's answered error, so a refusal (wrong address, too many tries) is handled
 * like a network failure. */
export function throwIfRefused({ error }: { error: { message?: string; status: number } | null }) {
  if (error) throw new Error(error.message ?? String(error.status));
}
