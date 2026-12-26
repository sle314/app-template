import { expect, test } from "./csp";
import { t } from "./text";

test.describe("with the system in dark", () => {
  // A dark system makes the first step, system to light, change the page.
  test.use({ colorScheme: "dark" });

  // The theme's head script and storage behave differently from browser to browser.
  test("the home page counts clicks and switches theme", { tag: "@cross-browser" }, async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: t("home.title") })).toBeVisible();
    await page.getByRole("button", { name: t("home.click") }).click();
    await expect(page.getByText(t("home.count", { count: 1 }))).toBeVisible();

    const html = page.locator("html");
    await expect(html).toHaveClass(/dark/);
    const system = t("theme.system");
    const light = t("theme.light");
    await page
      .getByRole("button", { name: t("theme.switch", { current: system, next: light }) })
      .click();
    await expect(html).not.toHaveClass(/dark/);

    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: t("theme.choose") }).click();
    await page.getByRole("menuitemradio", { name: t("theme.dark") }).click();
    await expect(html).toHaveClass(/dark/);
    await expect(page.getByRole("menu")).toBeHidden();
  });
});
