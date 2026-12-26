import { expect, test } from "./csp";
import { t } from "./text";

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

test("the footer leads to the privacy page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: t("footer.privacy") }).click();
  await expect(page.getByRole("heading", { level: 1, name: t("privacy.title") })).toBeVisible();
  // The contact section shows only where PRIVACY_CONTACT_URL is set, as a .env.local may.
  const sections = page
    .getByRole("heading", { level: 2 })
    .filter({ hasNotText: t("privacy.contact.title") });
  await expect(sections).toHaveText([t("privacy.kept.title"), t("privacy.hosting.title")]);
});
