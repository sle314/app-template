/** A cookie the page's own script can read, set beside the real session: it only decides
 * whether the header offers "Sign in" or "Sign out", so a signed-out visit asks the server
 * nothing. Everything that acts for a visitor checks the real session. */
export const SIGNED_IN_HINT = "signed-in";

export function hasSignedInHint(cookies: string): boolean {
  return cookies.split(";").some((cookie) => cookie.trim().startsWith(`${SIGNED_IN_HINT}=`));
}
