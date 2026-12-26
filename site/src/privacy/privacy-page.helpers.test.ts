import { afterEach, describe, expect, it, vi } from "vitest";
import { privacyPageView } from "@/privacy/privacy-page.helpers";

afterEach(() => {
  vi.restoreAllMocks();
});

const t = (key: string) => `<${key}>`;
const keys = (view: ReturnType<typeof privacyPageView>) => view.sections.map((s) => s.key);

describe("privacyPageView", () => {
  it("lists what the site keeps and its hosting, with sign-in's sections only while it is on", () => {
    expect(keys(privacyPageView(t, { signInOn: false, contactUrl: undefined }))).toEqual([
      "kept",
      "hosting",
    ]);
    expect(keys(privacyPageView(t, { signInOn: true, contactUrl: undefined }))).toEqual([
      "kept",
      "signIn",
      "cookies",
      "hosting",
    ]);
  });

  it("offers a contact only when a web or mailto address is set", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      privacyPageView(t, { signInOn: false, contactUrl: "javascript:alert(1)" }).contact,
    ).toBeNull();
    expect(
      privacyPageView(t, { signInOn: false, contactUrl: "mailto:hi@example.test" }).contact?.href,
    ).toBe("mailto:hi@example.test");
    expect(privacyPageView(t, { signInOn: false, contactUrl: undefined }).contact).toBeNull();
    expect(
      privacyPageView(t, { signInOn: false, contactUrl: "https://example.test/contact" }).contact,
    ).toEqual({
      title: "<contact.title>",
      text: "<contact.text>",
      link: "<contact.link>",
      href: "https://example.test/contact",
    });
  });
});
