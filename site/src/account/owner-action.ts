import "server-only";
import { unstable_rethrow } from "next/navigation";
import { currentOwner } from "@/account/session";
import type { rateLimiter } from "@/shared/rate-limiter";

// Not a "use server" file on purpose: nothing here may become a public endpoint.

export const SIGNED_OUT = { signedIn: false } as const;

/** What an action answers when it was refused before or around its own work. */
export type OwnerRefusal = { refused: "rateLimited" | "unavailable" };

/** The event names a family of actions logs under, so each keeps its own in the logs. */
export interface OwnerActionEvents {
  rateLimited: string;
  failed: string;
}

/** The checks every account action shares: the signed-in owner first, then a per-owner limit,
 * and no thrown error, so a server action always answers something the page can show. */
export function ownerActions({
  events,
  limiter,
}: {
  events: OwnerActionEvents;
  limiter: ReturnType<typeof rateLimiter>;
}) {
  /** Runs `run` for the signed-in owner; signed out, nothing runs. */
  async function asOwner<Outcome>(
    action: string,
    run: (owner: string) => Promise<Outcome>,
  ): Promise<Outcome | typeof SIGNED_OUT | OwnerRefusal> {
    const owner = await currentOwner();
    if (!owner) return SIGNED_OUT;
    if (!limiter.allow(owner, Date.now())) {
      console.warn(events.rateLimited, { action });
      return { refused: "rateLimited" };
    }
    try {
      return await run(owner);
    } catch (error) {
      unstable_rethrow(error);
      console.error(events.failed, {
        action,
        error: error instanceof Error ? error.message : String(error),
      });
      return { refused: "unavailable" };
    }
  }

  return { asOwner };
}
