import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "../../messages/en.json";

describe("messages", () => {
  const t = createTranslator({ locale: "en", messages });

  it("pluralises counts", () => {
    expect(t("home.count", { count: 0 })).toBe("Not clicked yet");
    expect(t("home.count", { count: 1 })).toBe("Clicked 1 time");
    expect(t("home.count", { count: 1200 })).toBe("Clicked 1,200 times");
  });

  it("names the current theme on the toggle", () => {
    expect(t("theme.toggle", { current: "dark" })).toBe("Change theme: Dark theme");
    expect(t("theme.toggle", { current: "system" })).toBe("Change theme: System theme");
  });
});
