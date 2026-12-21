import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("mobile feed photo previews keep multi-like badges on alternating corners", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display:none !important; }" });
  if ((await page.locator(".feed-photo-preview").count()) === 0) {
    await page.getByRole("button", { name: "Feed", exact: true }).click();
  }
  const previews = page.locator(".feed-photo-preview");
  await expect.poll(() => previews.count()).toBeGreaterThanOrEqual(3);
  for (const selector of [".feed-screen-premium", ".feed-scroll-surface", ".feed-main-header", ".feed-stickman-shell"]) {
    await expect(page.locator(selector).first()).toHaveCSS("background-color", "rgb(13, 15, 16)");
  }
  const first = previews.nth(0);
  const second = previews.nth(1);
  const firstBadge = first.getByRole("button", { name: /liked 17 times/i });
  const secondBadge = second.getByRole("button", { name: /liked 23 times/i });
  const firstMedia = first.locator("[data-feed-post-media]");
  const secondMedia = second.locator("[data-feed-post-media]");
  const captionBox = (await first.locator(".feed-post-caption").boundingBox())!;
  const commentIcon = (await first.getByRole("button", { name: "Open comments" }).boundingBox())!;
  const interactionIcon = (await first.getByRole("button", { name: "Start something fun based on this post" }).boundingBox())!;
  expect(commentIcon.x).toBeGreaterThan(captionBox.x + captionBox.width / 2);
  expect(interactionIcon.x - commentIcon.x).toBeGreaterThanOrEqual(40);
  expect(interactionIcon.x - commentIcon.x).toBeLessThanOrEqual(48);
  expect(Math.abs(commentIcon.y + commentIcon.height / 2 - (captionBox.y + captionBox.height / 2))).toBeLessThan(12);
  await expect(first.getByRole("button", { name: "Share to DM" })).toHaveCount(0);
  const [firstCardBox, secondCardBox, singleMediaBox] = await Promise.all([
    first.boundingBox(), second.boundingBox(), firstMedia.boundingBox(),
  ]);
  const postGap = secondCardBox!.y - (firstCardBox!.y + firstCardBox!.height);
  expect(postGap).toBeGreaterThanOrEqual(22);
  expect(postGap).toBeLessThanOrEqual(28);
  expect(singleMediaBox!.x).toBeGreaterThanOrEqual(firstCardBox!.x);
  expect(singleMediaBox!.x + singleMediaBox!.width).toBeLessThanOrEqual(firstCardBox!.x + firstCardBox!.width + 1);
  await expect(firstMedia).toHaveCSS("border-radius", "22px");
  await expect(firstBadge).toBeVisible();
  await expect(secondBadge).toBeVisible();
  const [leftBadge, leftMedia, rightBadge, rightMedia] = await Promise.all([
    firstBadge.boundingBox(), firstMedia.boundingBox(), secondBadge.boundingBox(), secondMedia.boundingBox(),
  ]);
  expect(leftBadge!.x - leftMedia!.x).toBeLessThan(40);
  expect(rightMedia!.x + rightMedia!.width - (rightBadge!.x + rightBadge!.width)).toBeLessThan(40);
  await expect(first.getByText("Start tapping")).toHaveCount(0);
  await expect(first.locator(".feed-photo-preview-likes")).toHaveCount(0);
  await first.getByRole("button", { name: "Start something fun based on this post" }).click();
  await expect(page.getByRole("dialog", { name: /Start something fun/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Start a Dare/i })).toBeVisible();
  const sheet = page.locator(".feed-fun-sheet");
  await expect(sheet).toHaveCSS("background-color", "rgb(13, 15, 16)");
  await expect(sheet).toHaveCSS("transition-duration", "0.42s, 0.32s");
  await expect.poll(() => sheet.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m42)).toBe(0);
  expect((await sheet.boundingBox())!.width).toBeGreaterThanOrEqual(page.viewportSize()!.width - 2);
  await page.screenshot({ path: `.tmp/feed-fun-sheet-${page.viewportSize()!.width}.png` });
  await page.getByRole("button", { name: "Close interaction choices" }).click();
  await expect(page.getByRole("dialog", { name: /Start something fun/i })).toHaveCount(0);
  await first.getByRole("button", { name: "Show cards started from this post" }).click();
  const captionText = (await first.locator(".feed-caption-copy > p").first().boundingBox())!;
  const chevron = (await first.locator(".feed-caption-toggle svg").boundingBox())!;
  expect(chevron.x).toBeGreaterThan(captionText.x + captionText.width - 4);
  expect(Math.abs(chevron.y + chevron.height / 2 - (captionText.y + captionText.height / 2))).toBeLessThan(8);
  await expect(first.locator(".feed-caption-toggle svg")).toHaveCSS("transform", "none");
  await expect(first.getByText("This post generated 2 dares · 3 predictions · 3 rumours")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await first.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/feed-photo-preview-${page.viewportSize()!.width}.png` });
});
