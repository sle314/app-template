import { afterEach, describe, expect, it, vi } from "vitest";
import { siteAddress } from "@/shared/site-url";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("siteAddress", () => {
  it("reads an http(s) address, and nothing from an unset one", () => {
    expect(siteAddress("https://example.org")?.href).toBe("https://example.org/");
    expect(siteAddress(undefined)).toBeUndefined();
    expect(siteAddress("")).toBeUndefined();
  });

  it("warns and leaves out an address that isn't one of its protocols", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(siteAddress("localhost:3000")).toBeUndefined();
    expect(siteAddress("javascript:alert(1)", "contact_invalid", ["https:"])).toBeUndefined();
    expect(warn).toHaveBeenCalledWith("site_url_invalid", { value: "localhost:3000" });
    expect(warn).toHaveBeenCalledWith("contact_invalid", { value: "javascript:alert(1)" });
  });
});
