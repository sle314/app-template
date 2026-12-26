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
    await page.getByRole("button", { name: t("theme.toggle", { current: "system" }) }).click();
    await expect(html).not.toHaveClass(/dark/);

    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: t("theme.toggle", { current: "light" }) }).click();
    await expect(html).toHaveClass(/dark/);
  });
});

test("an unknown address shows the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: t("notFound.title") })).toBeVisible();
});

test("every page sends a content security policy", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain("object-src 'none'");
  expect(response?.headers()["permissions-policy"]).toContain("camera=()");
  expect(response?.headers()["cross-origin-opener-policy"]).toBe("same-origin");
});

test("the first Tab shows a link that skips to the page's content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: t("site.skipToContent") });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});
