import { type Locator, type Page, test } from "@playwright/test";
import { expect } from "./csp";

const LARGE_FONT_PX = 40;
const HIDDEN = ".sr-only, input[aria-hidden=true]";

/** Sets the browser's default font to 40 px, the largest Chrome offers; call it before
 * `page.goto`. It sets the real setting, unlike an `html` font-size rule, so rem media and
 * container queries follow it too. Only Chromium lets a test change it: other browsers skip. */
export async function useLargeFont(page: Page) {
  test.skip(
    page.context().browser()?.browserType().name() !== "chromium",
    "only Chromium can set the default font size",
  );
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Page.enable");
  await devtools.send("Page.setFontSizes", {
    fontSizes: { standard: LARGE_FONT_PX, fixed: LARGE_FONT_PX * 0.8 },
  });
}

/** Checks nothing scrolls sideways, page or panel, and nothing in `boxes` reaches past its box's
 * edge, is cut short or breaks a word over two lines; what a box scrolls on purpose, such as a
 * wide table, is left out. */
export async function expectFitsBoxes(page: Page, boxes: Locator) {
  await expect(boxes.first()).toBeVisible();
  expect(
    await page.evaluate(() => getComputedStyle(document.documentElement).fontSize),
    "the large font took effect",
  ).toBe(`${LARGE_FONT_PX}px`);
  const width = page.viewportSize()?.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

  const panelsScrolling = await boxes.first().evaluate((box) => {
    const scrolling = [];
    for (let each = box.parentElement; each; each = each.parentElement) {
      if (each.scrollWidth > each.clientWidth && getComputedStyle(each).overflowX !== "visible")
        scrolling.push(each.tagName);
    }
    return scrolling;
  });
  expect(panelsScrolling, "panels scrolling sideways").toEqual([]);

  const misfits = await boxes.evaluateAll(
    (all, hidden) =>
      all.flatMap((box) => {
        const edges = box.getBoundingClientRect();
        const scrolledInBox = (each: Element) => {
          for (let up = each.parentElement; up && up !== box; up = up.parentElement) {
            if (["auto", "scroll"].includes(getComputedStyle(up).overflowX)) return true;
          }
          return false;
        };
        const shown = [...box.querySelectorAll("*")].filter(
          (each) => !each.closest(hidden) && !scrolledInBox(each),
        );
        const name = (each: Element) =>
          each.textContent?.trim().slice(0, 40) || `${each.tagName} ${each.getAttribute("class")}`;

        const pastEdge = shown
          .filter((each) => {
            const own = each.getBoundingClientRect();
            return own.width > 0 && (own.right > edges.right + 1.5 || own.left < edges.left - 1.5);
          })
          .map((each) => `past edge: ${name(each)}`);
        const cut = shown
          .filter(
            (each) =>
              each.children.length === 0 &&
              each.textContent?.trim() &&
              each.scrollWidth > each.clientWidth + 1,
          )
          .map((each) => `cut: ${name(each)}`);

        const broken: string[] = [];
        const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        for (let node = texts.nextNode(); node; node = texts.nextNode()) {
          if (node.parentElement?.closest(hidden)) continue;
          // A line may end after a hyphen, as in "short-lived", without breaking a word.
          for (const word of (node.textContent ?? "").matchAll(/[^\s-]+/g)) {
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
            if (tops.size > 1) broken.push(`broken: ${word[0]}`);
          }
        }
        return [...pastEdge, ...cut, ...broken];
      }),
    HIDDEN,
  );
  expect(misfits).toEqual([]);
}
