import { afterEach, describe, expect, it, vi } from "vitest";
import { createSessionCheck } from "@/account/session-check";

afterEach(() => {
  vi.restoreAllMocks();
});

const answering = (response: () => Promise<Response>) => {
  const readSession = vi.fn((_signal: AbortSignal) => response());
  const publish = vi.fn();
  return { readSession, publish, check: createSessionCheck(readSession, publish) };
};

describe("createSessionCheck", () => {
  it("asks once per page load, and only when the hint says signed in", async () => {
    const { readSession, check } = answering(async () => Response.json({ user: {} }));
    await check(false);
    expect(readSession).not.toHaveBeenCalled();
    await check(true);
    await check(true);
    expect(readSession).toHaveBeenCalledTimes(1);
    expect(readSession.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal);
  });

  it("publishes signed in for a session and signed out for none", async () => {
    const live = answering(async () => Response.json({ session: {}, user: {} }));
    await live.check(true);
    expect(live.publish).toHaveBeenCalledWith(true);
    const ended = answering(async () => Response.json(null));
    await ended.check(true);
    expect(ended.publish).toHaveBeenCalledWith(false);
  });

  it("publishes nothing and says why when the check fails or times out", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const refused = answering(async () => new Response(null, { status: 500 }));
    await refused.check(true);
    expect(warn).toHaveBeenCalledWith("session_check_failed", { status: 500 });
    const timedOut = answering(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    await timedOut.check(true);
    expect(warn).toHaveBeenCalledWith("session_check_failed", {
      error: "The operation timed out.",
    });
    expect(refused.publish).not.toHaveBeenCalled();
    expect(timedOut.publish).not.toHaveBeenCalled();
  });
});
