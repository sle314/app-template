"use server";

import { ownerActions } from "@/account/owner-action";
import { rateLimiter } from "@/shared/rate-limiter";

const { asOwner } = ownerActions({
  events: { rateLimited: "account_action_rate_limited", failed: "account_action_failed" },
  limiter: rateLimiter({ limit: 30, windowMs: 60_000 }),
});

/** The shape every action takes, to copy: whether the server sees this visitor signed in. */
export async function confirmSignedIn() {
  return asOwner("confirmSignedIn", async () => ({ signedIn: true }) as const);
}
