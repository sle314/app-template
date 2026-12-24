import { afterEach, describe, expect, it, vi } from "vitest";
import { signInSettings } from "@/account/sign-in-settings";

const ALL = {
  BETTER_AUTH_SECRET: "secret",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "google-secret",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("signInSettings", () => {
  it("is on only when every key is set, an empty one counting as unset", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(signInSettings(ALL)).toEqual({
      secret: "secret",
      googleId: "id",
      googleSecret: "google-secret",
      baseURL: undefined,
    });
    for (const key of Object.keys(ALL)) {
      expect(signInSettings({ ...ALL, [key]: "" })).toBeNull();
      expect(signInSettings({ ...ALL, [key]: undefined })).toBeNull();
      expect(warn).toHaveBeenLastCalledWith("sign_in_off_keys_missing", { missing: [key] });
    }
  });

  it("stays quiet with no keys at all, the template's default", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(signInSettings({})).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("is off in production without the site's address, so Host never names Google's callback", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(signInSettings({ ...ALL, NODE_ENV: "production" })).toBeNull();
    expect(warn).toHaveBeenCalledWith("sign_in_off_site_url_missing");
    const withUrl = { ...ALL, NODE_ENV: "production", BETTER_AUTH_URL: "https://example.test" };
    expect(signInSettings(withUrl)?.baseURL).toBe("https://example.test");
  });

  it("takes the site's address from SITE_URL, then BETTER_AUTH_URL", () => {
    const local = { ...ALL, BETTER_AUTH_URL: "http://localhost:3000" };
    expect(signInSettings({ ...local, SITE_URL: "https://example.test/" })?.baseURL).toBe(
      "https://example.test",
    );
    expect(signInSettings(local)?.baseURL).toBe("http://localhost:3000");
    expect(signInSettings({ ...local, BETTER_AUTH_URL: "" })?.baseURL).toBeUndefined();
  });
});
