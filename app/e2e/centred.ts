import { expect, type Page } from "@playwright/test";

const CENTRE_TOLERANCE_PX = 8;

/** The open window sits in the middle of the screen and nothing in it is wider than its place; Escape then closes it. */
export async function expectCentredWindow(page: Page, name: string | RegExp) {
  const window_ = page.getByRole("dialog", { name });
  await expect(window_).toBeVisible();
  await expect.poll(() => window_.evaluate((dialog) => {
    const box = dialog.getBoundingClientRect(), room = dialog.parentElement!.getBoundingClientRect();
    return Math.round(Math.max(Math.abs((box.left - room.left) - (room.right - box.right)), Math.abs((box.top - room.top) - (room.bottom - box.bottom))));
  })).toBeLessThanOrEqual(CENTRE_TOLERANCE_PX);
  const tooWide = await window_.evaluate((dialog) => [...dialog.querySelectorAll("*")]
    .filter((e) => e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1 && !["visible", "clip"].includes(getComputedStyle(e).overflowX) && getComputedStyle(e).textOverflow !== "ellipsis")
    .map((e) => e.outerHTML.slice(0, 120)));
  expect(tooWide).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(window_).toBeHidden();
}
