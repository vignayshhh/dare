import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("feed dare and play carousels swipe on mobile and open preview cards", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display:none !important; }" });
  if ((await page.locator(".feed-interlude").count()) === 0) {
    await page.getByRole("button", { name: "Feed", exact: true }).click();
  }
  const dare = page.getByRole("region", { name: "Dares in your Circle" });
  const play = page.getByRole("region", { name: "The plot thickens" });
  await expect(dare).toBeVisible();
  await expect(play).toBeAttached();
  const postsBeforeDares = await page.locator(".feed-photo-preview").count();
  expect(postsBeforeDares).toBeGreaterThanOrEqual(3);
  for (const rail of [dare, play]) {
    const track = rail.locator(".feed-interlude-track");
    expect(await track.locator(":scope > button").count()).toBeGreaterThanOrEqual(3);
    await rail.scrollIntoViewIfNeeded();
    const metrics = await track.evaluate((element) => ({ width: element.clientWidth, content: element.scrollWidth }));
    expect(metrics.content).toBeGreaterThan(metrics.width);
    await track.evaluate((element) => { element.scrollLeft = 0; });
    await rail.screenshot({ path: `.tmp/feed-${rail === dare ? "dares" : "play"}-carousel-${page.viewportSize()!.width}.png` });
    await track.evaluate((element) => { element.scrollLeft = 180; });
    await expect.poll(() => track.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  }
  await dare.locator('.feed-interlude-dare[data-preview="true"]').first().click();
  await expect(page.getByRole("dialog", { name: "Preview dare card" })).toBeVisible();
  await page.getByRole("button", { name: "Close preview" }).click();
  await expect(page.getByRole("dialog", { name: "Preview dare card" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
