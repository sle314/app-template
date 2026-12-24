import { afterEach, describe, expect, it, vi } from "vitest";
import { ownerActions, SIGNED_OUT } from "@/account/owner-action";
import { currentOwner } from "@/account/session";
import { rateLimiter } from "@/shared/rate-limiter";

vi.mock("@/account/session", () => ({ currentOwner: vi.fn() }));

const ownerMock = vi.mocked(currentOwner);
const EVENTS = { rateLimited: "thing_rate_limited", failed: "thing_failed" };
const actions = (limit = 10) =>
  ownerActions({ events: EVENTS, limiter: rateLimiter({ limit, windowMs: 60_000 }) });

afterEach(() => {
  vi.restoreAllMocks();
  ownerMock.mockReset();
});

describe("asOwner", () => {
  it("runs the action for the signed-in owner", async () => {
    ownerMock.mockResolvedValue("google:1");
    const run = vi.fn(async (owner: string) => ({ saved: owner }));
    expect(await actions().asOwner("save", run)).toEqual({ saved: "google:1" });
  });

  it("runs nothing signed out", async () => {
    ownerMock.mockResolvedValue(null);
    const run = vi.fn(async () => "done");
    expect(await actions().asOwner("save", run)).toBe(SIGNED_OUT);
    expect(run).not.toHaveBeenCalled();
  });

  it("refuses an owner over the limit, saying so, while another still gets through", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { asOwner } = actions(1);
    const run = async () => "done";
    ownerMock.mockResolvedValue("google:1");
    expect(await asOwner("save", run)).toBe("done");
    expect(await asOwner("save", run)).toEqual({ refused: "rateLimited" });
    expect(warn).toHaveBeenCalledWith("thing_rate_limited", { action: "save" });
    ownerMock.mockResolvedValue("google:2");
    expect(await asOwner("save", run)).toBe("done");
  });

  it("answers unavailable for a thrown error, logging only its message", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    ownerMock.mockResolvedValue("google:1");
    const answer = await actions().asOwner("save", async () => {
      throw new Error("connection reset");
    });
    expect(answer).toEqual({ refused: "unavailable" });
    expect(error).toHaveBeenCalledWith("thing_failed", {
      action: "save",
      error: "connection reset",
    });
  });

  it("lets Next's own control-flow errors through", async () => {
    ownerMock.mockResolvedValue("google:1");
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/;307;",
    });
    await expect(
      actions().asOwner("save", async () => {
        throw redirect;
      }),
    ).rejects.toBe(redirect);
  });
});
