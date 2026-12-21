import { expect, test } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

test("one mobile swipe advances a text card with native reel motion", async ({ page, context }) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).tap();

  const reel = page.locator(".prediction-reel:visible");
  await expect.poll(() => reel.locator(".prediction-feed-page").count())
    .toBeGreaterThan(1);
  const firstCard = reel.locator(".prediction-feed-page").first();
  await expect(firstCard).toHaveClass(/prediction-feed-page--active/);
  const box = await firstCard.boundingBox();
  expect(box).not.toBeNull();

  const x = box!.x + box!.width / 2;
  const startY = box!.y + box!.height * 0.76;
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ x, y: startY, id: 1 }],
  });
  for (let step = 1; step <= 8; step += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: startY - step * 50, id: 1 }],
    });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(reel.locator(".prediction-feed-page").nth(1))
    .toHaveClass(/prediction-feed-page--active/);
});
