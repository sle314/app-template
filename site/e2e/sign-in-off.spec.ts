import { expect, test } from "./csp";
import { t } from "./text";

// Against a build with none of sign-in's keys, as the template ships.

test("without sign-in's keys, the header has no account button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: t("home.title") })).toBeVisible();
  // The theme switcher's two buttons alone; hidden too, as the account button hides until the
  // page has run.
  await expect(page.getByRole("banner").getByRole("button", { includeHidden: true })).toHaveCount(
    2,
  );
});

test("without sign-in's keys, the sign-in routes answer 404", async ({ request }) => {
  expect((await request.get("/api/auth/get-session")).status()).toBe(404);
  expect((await request.post("/api/auth/sign-in/social")).status()).toBe(404);
});
