import { describe, expect, it } from "vitest";
import { noticeOf, withoutSignInError } from "@/account/sign-in-error-notice.helpers";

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
  it("puts this page's own problem before a failure the app marked in the address", () => {
    expect(noticeOf("signOutFailed", "?signInFailed=1")).toBe("signOutFailed");
    expect(noticeOf(null, "?signInFailed=1&error=access_denied")).toBe("signInFailed");
    expect(noticeOf(null, "?error=access_denied")).toBeNull();
  });
});
