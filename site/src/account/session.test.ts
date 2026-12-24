import { afterEach, describe, expect, it, vi } from "vitest";
import { siteAuth } from "@/account/auth";
import { currentOwner } from "@/account/session";

vi.mock("@/account/auth", () => ({ siteAuth: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const siteAuthMock = vi.mocked(siteAuth);
const withSession = (getSession: () => Promise<unknown>) =>
  siteAuthMock.mockReturnValue({ api: { getSession } } as unknown as ReturnType<typeof siteAuth>);

afterEach(() => {
  vi.restoreAllMocks();
  siteAuthMock.mockReset();
});

describe("currentOwner", () => {
  it("reads the owner id from the session", async () => {
    withSession(async () => ({ user: { owner: "google:1" } }));
    expect(await currentOwner()).toBe("google:1");
  });

  it("is null when signed out", async () => {
    withSession(async () => null);
    expect(await currentOwner()).toBeNull();
  });

  it("is null when sign-in is off", async () => {
    siteAuthMock.mockReturnValue(null);
    expect(await currentOwner()).toBeNull();
  });

  it("is null, and says why, when the session can't be read", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    withSession(async () => {
      throw new TypeError("Invalid URL");
    });
    expect(await currentOwner()).toBeNull();
    expect(warn).toHaveBeenCalledWith("session_read_failed", { error: "Invalid URL" });
  });

  it("lets Next's own control-flow errors through", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/;307;",
    });
    withSession(async () => {
      throw redirect;
    });
    await expect(currentOwner()).rejects.toBe(redirect);
  });
});
