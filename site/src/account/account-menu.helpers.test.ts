import { describe, expect, it } from "vitest";
import { signInUrls, throwIfRefused } from "@/account/account-menu.helpers";

describe("signInUrls", () => {
  it("comes back to a bare page, marked as failed when it doesn't work out", () => {
    expect(signInUrls("https://example.test/")).toEqual({
      callbackURL: "/",
      errorCallbackURL: "/?signInFailed=1",
    });
  });

  it("keeps the page's own query and hash", () => {
    expect(signInUrls("https://example.test/list?tab=2#top")).toEqual({
      callbackURL: "/list?tab=2#top",
      errorCallbackURL: "/list?tab=2&signInFailed=1#top",
    });
  });

  it("drops an earlier failure's keys", () => {
    expect(
      signInUrls("https://example.test/?signInFailed=1&error=access_denied&error_description=x"),
    ).toEqual({ callbackURL: "/", errorCallbackURL: "/?signInFailed=1" });
  });
});

describe("throwIfRefused", () => {
  it("throws for an answer the server refused, so the page shows its notice", () => {
    expect(() => throwIfRefused({ error: { status: 429 } })).toThrow("429");
    expect(() => throwIfRefused({ error: { message: "Invalid origin", status: 403 } })).toThrow(
      "Invalid origin",
    );
    expect(() => throwIfRefused({ error: null })).not.toThrow();
  });
});
