import { expect, type Page } from "@playwright/test";

const PRIMARY = 'main [data-style="primary"], main .rn-link-primary';

/** Each screen offers one obvious next step: never two primary buttons in view. */
export async function expectOnePrimaryAtMost(page: Page, paths: readonly string[]) {
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading").first()).toBeAttached();
    expect(await page.locator(PRIMARY).filter({ visible: true }).count(), `primary buttons on ${path}`).toBeLessThanOrEqual(1);
  }
}
