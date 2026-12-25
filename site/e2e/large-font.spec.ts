import { test } from "./csp";
import { expectFitsBoxes, useLargeFont } from "./large-font";

test.use({ viewport: { width: 375, height: 800 } });

test("the home and privacy pages fit a phone at the largest browser font", async ({ page }) => {
  await useLargeFont(page);
  const landmarks = page.locator("header, main, footer");
  for (const path of ["/", "/privacy"]) {
    await page.goto(path);
    await expectFitsBoxes(page, landmarks);
  }
});
