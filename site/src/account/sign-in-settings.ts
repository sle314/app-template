import { parseSiteUrl } from "@/shared/metadata-base";

export interface SignInSettings {
  secret: string;
  googleId: string;
  googleSecret: string;
  /** The site's own address, for Google's callback; unset only in dev, where requests name it.
   * BETTER_AUTH_URL stands in where SITE_URL is left unset, as in local dev. */
  baseURL: string | undefined;
}

const KEYS = ["BETTER_AUTH_SECRET", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"];

/** Sign-in is on only when every key is set (an empty one counts as unset), so local runs,
 * tests and a deploy without them show no sign-in at all. Off for a reason other than no keys,
 * it says why in the logs, never with a value. */
export function signInSettings(
  env: Record<string, string | undefined> = process.env,
): SignInSettings | null {
  const secret = env.BETTER_AUTH_SECRET;
  const googleId = env.GOOGLE_CLIENT_ID;
  const googleSecret = env.GOOGLE_CLIENT_SECRET;
  if (!secret || !googleId || !googleSecret) {
    const missing = KEYS.filter((key) => !env[key]);
    if (missing.length < KEYS.length) console.warn("sign_in_off_keys_missing", { missing });
    return null;
  }
  const baseURL = parseSiteUrl(env.SITE_URL)?.origin ?? (env.BETTER_AUTH_URL || undefined);
  // Without it Better Auth builds Google's callback from the request's Host header.
  if (!baseURL && env.NODE_ENV === "production") {
    console.warn("sign_in_off_site_url_missing");
    return null;
  }
  return { secret, googleId, googleSecret, baseURL };
}

/** Whether visitors can sign in on this deploy. Read while a page renders, which for a
 * prerendered page means at build time. */
export const signInOn = (): boolean => signInSettings() !== null;
