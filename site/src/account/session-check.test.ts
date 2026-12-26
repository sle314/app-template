import { afterEach, describe, expect, it, vi } from "vitest";
import { createSessionCheck } from "@/account/session-check";
import type { FetchedJson } from "@/shared/fetch-json";

afterEach(() => {
  vi.restoreAllMocks();
});

const answering = (session: FetchedJson) => {
  const readSession = vi.fn(async () => session);
  const publish = vi.fn();
  return { readSession, publish, check: createSessionCheck(readSession, publish) };
};

describe("createSessionCheck", () => {
  it("asks once per page load, only when the hint says signed in, and publishes the answer", async () => {
    const live = answering({ ok: true, status: 200, json: { session: {}, user: {} } });
    await live.check(false);
    expect(live.readSession).not.toHaveBeenCalled();
    await live.check(true);
    await live.check(true);
    expect(live.readSession).toHaveBeenCalledOnce();
    expect(live.publish).toHaveBeenCalledExactlyOnceWith(true);
    const ended = answering({ ok: true, status: 200, json: null });
    await ended.check(true);
    expect(ended.publish).toHaveBeenCalledWith(false);
  });

  it("publishes nothing and says why when the check fails or times out", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const refused = answering({
      ok: false,
      failed: "status",
      status: 500,
      response: new Response(null, { status: 500 }),
    });
    await refused.check(true);
    expect(warn).toHaveBeenCalledWith("session_check_failed", { status: 500 });
    const timedOut = answering({
      ok: false,
      failed: "network",
      aborted: false,
      error: new DOMException("The operation timed out.", "TimeoutError"),
    });
    await timedOut.check(true);
    expect(warn).toHaveBeenCalledWith("session_check_failed", {
      error: "The operation timed out.",
    });
    expect(refused.publish).not.toHaveBeenCalled();
    expect(timedOut.publish).not.toHaveBeenCalled();
  });
});
