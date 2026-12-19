import { expect, test } from "@playwright/test";
import messages from "../messages/en.json" with { type: "json" };

test("the home page counts clicks and switches theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: messages.home.title })).toBeVisible();
  await page.getByRole("button", { name: messages.home.click }).click();
  await expect(page.getByText("Clicked 1 time")).toBeVisible();

  const html = page.locator("html");
  const themeButton = page.getByRole("button", { name: /Change theme/ });
  await themeButton.click(); // system → light
  await themeButton.click(); // light → dark
  await expect(html).toHaveClass(/dark/);
});

test("an unknown address shows the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: messages.notFound.title })).toBeVisible();
});
