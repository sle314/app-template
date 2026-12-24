import { describe, expect, it } from "vitest";
import { noticeOf, signInFailed, withoutSignInError } from "@/account/sign-in-error-notice.helpers";

describe("signInFailed", () => {
  it("is true only with the app's own marker", () => {
    expect(signInFailed("?signInFailed=1")).toBe(true);
    expect(signInFailed("?signInFailed=1&error=access_denied")).toBe(true);
    expect(signInFailed("?error=access_denied")).toBe(false);
    expect(signInFailed("")).toBe(false);
  });
});

describe("withoutSignInError", () => {
  it("drops the marker and Better Auth's and Google's keys, keeping the rest and the hash", () => {
    expect(
      withoutSignInError(
        "https://example.test/list?tab=2&signInFailed=1&error=access_denied&error_description=x#top",
      ),
    ).toBe("/list?tab=2#top");
    expect(withoutSignInError("https://example.test/?signInFailed=1")).toBe("/");
  });
});

describe("noticeOf", () => {
  it("puts this page's own problem before a failure in the address, and is null for neither", () => {
    expect(noticeOf("signOutFailed", "?signInFailed=1")).toBe("signOutFailed");
    expect(noticeOf(null, "?signInFailed=1")).toBe("signInFailed");
    expect(noticeOf("signInStartFailed", "")).toBe("signInStartFailed");
    expect(noticeOf(null, "")).toBeNull();
  });
});
