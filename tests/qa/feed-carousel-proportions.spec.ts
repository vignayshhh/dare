import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("mobile feed carousel is broad and swipes between two photos", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display:none !important; }" });
  if ((await page.locator(".feed-photo-preview").count()) === 0) {
    await page.getByRole("button", { name: "Feed", exact: true }).click();
  }
  const carousel = page.locator(".feed-photo-preview").nth(1);
  await expect(carousel).toBeAttached({ timeout: 15_000 });
  await carousel.scrollIntoViewIfNeeded();
  const slides = carousel.locator("[data-carousel-slide]");
  await expect(slides).toHaveCount(2);
  const first = (await slides.first().boundingBox())!;
  const frame = (await carousel.locator("[data-feed-post-media]").boundingBox())!;
  expect(first.width / first.height).toBeGreaterThan(0.8);
  expect(first.width / frame.width).toBeGreaterThan(0.85);
  await carousel.getByRole("button", { name: "Next image" }).click();
  await expect.poll(async () => {
    const second = await slides.nth(1).boundingBox();
    return Math.abs((second?.x ?? 0) - frame.x);
  }).toBeLessThan(15);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `.tmp/feed-carousel-${page.viewportSize()!.width}.png` });
});
