import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSiteUrl } from "@/shared/metadata-base";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseSiteUrl", () => {
  it("reads an http(s) address", () => {
    expect(parseSiteUrl("https://example.org")?.href).toBe("https://example.org/");
  });

  it("leaves an unset address to Next", () => {
    expect(parseSiteUrl(undefined)).toBeUndefined();
    expect(parseSiteUrl("")).toBeUndefined();
  });

  it.each(["example.org", "localhost:3000"])(
    "warns and ignores %s, which is not an http(s) address",
    (value) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(parseSiteUrl(value)).toBeUndefined();
      expect(warn).toHaveBeenCalledWith("site_url_invalid", { value });
    },
  );
});
