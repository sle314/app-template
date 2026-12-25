import { describe, expect, it } from "vitest";
import { signInUrls, throwIfRefused } from "@/account/account-menu.helpers";

describe("signInUrls", () => {
  const long = `/list?q=${"x".repeat(700)}`;
  it.each([
    ["a bare page", "/", "/", "/?signInFailed=1"],
    [
      "the page's own query and hash",
      "/list?tab=2#top",
      "/list?tab=2#top",
      "/list?tab=2&signInFailed=1#top",
    ],
    [
      "no earlier failure's keys",
      "/?signInFailed=1&error=access_denied&error_description=x",
      "/",
      "/?signInFailed=1",
    ],
    [
      "the path alone for an address too long for the cookie",
      long,
      "/list",
      "/list?signInFailed=1",
    ],
  ])("comes back with %s", (_, page, callbackURL, errorCallbackURL) => {
    expect(signInUrls(`https://example.test${page}`)).toEqual({ callbackURL, errorCallbackURL });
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
