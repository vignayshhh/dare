import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

async function swipeUp(page: Page, context: BrowserContext, target: ReturnType<Page["locator"]>) {
  const box = await target.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const startY = box!.y + box!.height * 0.72;
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ x, y: startY, id: 1 }],
  });
  for (let step = 1; step <= 8; step += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: startY - step * 35, id: 1 }],
    });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("last Play card reveals an end marker and never jumps to the first card", async ({ page, context }, info) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).evaluate((element: HTMLButtonElement) => element.click());

  const reel = page.locator(".prediction-reel:visible");
  await expect.poll(() => reel.locator(".prediction-feed-page").count()).toBeGreaterThan(1);
  // The local preview cards appear first; wait for the saved feed to finish appending.
  await expect.poll(async () => {
    const first = await reel.locator(".prediction-feed-page").count();
    await page.waitForTimeout(1500);
    return (await reel.locator(".prediction-feed-page").count()) === first;
  }, { timeout: 15_000 }).toBe(true);
  const last = reel.locator(".prediction-feed-page").last();
  await reel.evaluate((element) => element.scrollTo({ top: element.scrollHeight, behavior: "instant" }));
  await last.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
  await expect(last).toHaveClass(/prediction-feed-page--active/);

  await swipeUp(page, context, last);
  const end = reel.getByTestId("play-reel-end");
  await expect(end).toBeInViewport();
  await page.waitForTimeout(650);
  await expect(last).toHaveClass(/prediction-feed-page--active/);
  await expect(end).toBeInViewport();
  await page.screenshot({ path: `.tmp/play-reel-end-${info.project.name}.png` });

  await swipeUp(page, context, last);
  await page.waitForTimeout(650);
  await expect(last).toHaveClass(/prediction-feed-page--active/);
  await expect(end).toBeInViewport();
});

test("Truth-only Play deck also stays at its end", async ({ page, context }) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).evaluate((element: HTMLButtonElement) => element.click());
  await page.getByRole("button", { name: /Filter cards:/ }).click();
  await page.getByRole("button", { name: "Truths", exact: true }).click();

  const reel = page.locator("[data-active-truth-index]:visible");
  const cards = reel.locator("[data-truth-reel-index]");
  await expect.poll(() => cards.count()).toBeGreaterThan(0);
  const last = cards.last();
  await last.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
  await swipeUp(page, context, last);
  const end = reel.getByTestId("play-reel-end");
  await expect(end).toBeInViewport();
  await page.waitForTimeout(650);
  await expect(end).toBeInViewport();
});
