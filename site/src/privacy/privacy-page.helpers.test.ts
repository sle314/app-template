import { afterEach, describe, expect, it, vi } from "vitest";
import { privacyPageView } from "@/privacy/privacy-page.helpers";

afterEach(() => {
  vi.restoreAllMocks();
});

const t = (key: string) => `<${key}>`;

describe("privacyPageView", () => {
  it("puts the sections features add between what the site keeps and hosting", () => {
    const signIn = { key: "signIn", title: "Signing in", text: "…" };
    const view = privacyPageView(t, { featureSections: [signIn], contactUrl: undefined });
    expect(view.sections.map((section) => section.key)).toEqual(["kept", "signIn", "hosting"]);
  });

  it("offers a contact only when a web or mailto address is set", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const contact = (contactUrl: string | undefined) => privacyPageView(t, { contactUrl }).contact;
    expect(contact(undefined)).toBeNull();
    expect(contact("javascript:alert(1)")).toBeNull();
    expect(contact("mailto:hi@example.test")?.href).toBe("mailto:hi@example.test");
    expect(contact("https://example.test/contact")).toEqual({
      title: "<contact.title>",
      text: "<contact.text>",
      link: "<contact.link>",
      href: "https://example.test/contact",
    });
  });
});
