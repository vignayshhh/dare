import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./helpers";

async function swipeAcross(page: Page, card: import("@playwright/test").Locator, direction: 1 | -1) {
  const box = await card.boundingBox();
  if (!box) throw new Error("Preview card is not visible");
  const y = box.y + box.height * 0.43;
  const startX = box.x + (direction === 1 ? box.width * 0.23 : box.width * 0.77);
  const endX = box.x + (direction === 1 ? box.width * 0.77 : box.width * 0.23);
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(endX, y, { steps: 10 });
  await page.mouse.up();
}

test("sourced text cards flip to their finalized original-content back", async ({ page }, info) => {
  await signIn(page, "A");
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Play", exact: true }).evaluate((button: HTMLButtonElement) => button.click());
  const previews = page.locator('.pop-main-screen:visible [data-preview-card-id="local-promise-tug-preview"], .pop-main-screen:visible [data-preview-card-id="local-prediction-card-preview"]');
  await expect(previews).toHaveCount(2);

  for (const [index, caption] of [
    [0, "Same crew. Goa next. Who is finally booking the tickets?"],
    [1, "Goa plan? I am definitely coming this time."],
  ] as const) {
    const card = previews.nth(index);
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(card).toHaveAttribute("data-side", "text");
    await expect(card.getByRole("button", { name: /^Flip .* card$/ })).toBeVisible();
    const frontPanel = card.locator(".play-card-vote-summary");
    await expect(frontPanel).toHaveCSS("border-top-width", "0px");
    await swipeAcross(page, card, 1);
    await expect(card).toHaveAttribute("data-side", "back");
    await card.getByRole("tab", { name: "Original post" }).click();
    await expect(card.locator(".preview-source-content blockquote")).toHaveText(caption);
    await expect(card.locator(".preview-source-content img")).toBeVisible();
    await expect.poll(() => card.locator(".preview-source-content img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(card.locator(".preview-text-card-flip-back .promise-tug-stage")).toHaveCount(0);
    await page.waitForTimeout(320);
    await page.screenshot({ path: `.tmp/play-dares-ui/${info.project.name}-flipped-${index}.png` });
    await swipeAcross(page, card, -1);
    await expect(card).toHaveAttribute("data-side", "text");
  }
});
