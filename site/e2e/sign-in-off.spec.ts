import { createTranslator } from "next-intl";
import messages from "../messages/en.json" with { type: "json" };
import { expect, test } from "./csp";

// Against a build with none of sign-in's keys, as the template ships.
const t = createTranslator({ locale: "en", messages });

test("without sign-in's keys, the header has no account button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: t("home.title") })).toBeVisible();
  // The theme toggle alone; hidden too, as the account button hides until the page has run.
  await expect(page.getByRole("banner").getByRole("button", { includeHidden: true })).toHaveCount(
    1,
  );
});

test("the footer leads to the privacy page, which leaves out signing in", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: t("footer.privacy") }).click();
  await expect(page.getByRole("heading", { level: 1, name: t("privacy.title") })).toBeVisible();
  // The contact section shows only where PRIVACY_CONTACT_URL is set, as a .env.local may.
  const sections = page
    .getByRole("heading", { level: 2 })
    .filter({ hasNotText: t("privacy.contact.title") });
  await expect(sections).toHaveText([t("privacy.kept.title"), t("privacy.hosting.title")]);
});

test("without sign-in's keys, the sign-in routes answer 404", async ({ request }) => {
  expect((await request.get("/api/auth/get-session")).status()).toBe(404);
  expect((await request.post("/api/auth/sign-in/social")).status()).toBe(404);
});
