import { afterEach, expect, it, vi } from "vitest";
import { addressFromEnv } from "@/shared/site-url";

afterEach(() => {
  vi.restoreAllMocks();
});

it("reads an address of an allowed protocol, and warns and leaves out any other", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(addressFromEnv("https://example.org")?.href).toBe("https://example.org/");
  expect(addressFromEnv(undefined)).toBeUndefined();
  expect(addressFromEnv("localhost:3000")).toBeUndefined();
  expect(
    addressFromEnv("javascript:alert(1)", {
      protocols: ["https:"],
      invalidEvent: "contact_invalid",
    }),
  ).toBeUndefined();
  expect(warn).toHaveBeenCalledWith("site_url_invalid", { value: "localhost:3000" });
  expect(warn).toHaveBeenCalledWith("contact_invalid", { value: "javascript:alert(1)" });
});
