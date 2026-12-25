import "server-only";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { siteAuth } from "@/account/auth";
import { errorMessage } from "@/shared/error-message";

/** The signed-in visitor's owner id, from the session cookie alone; null when signed out or
 * sign-in is off. A session that can't be read counts as signed out, so whatever asks fails
 * closed instead of erroring. */
export async function currentOwner(): Promise<string | null> {
  const auth = siteAuth();
  if (!auth) return null;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user.owner ?? null;
  } catch (error) {
    unstable_rethrow(error);
    console.warn("session_read_failed", { error: errorMessage(error) });
    return null;
  }
}
