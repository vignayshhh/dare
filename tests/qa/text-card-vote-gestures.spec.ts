import { expect, test } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

test.beforeEach(async ({ page }) => {
  const devBadge = page.getByRole("button", { name: "Collapse issues badge", exact: true });
  await page.addLocatorHandler(devBadge, () => devBadge.click());
});

for (const choice of ["WILL KEEP", "WILL BREAK"]) {
test(`${choice} visibly transitions into its confirmation`, async ({ page }, testInfo) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).tap();
  const controls = page.locator(".prediction-feed-page--active .text-card-votes");
  await expect(controls.getByRole("button", { name: choice, exact: true })).toBeVisible();
  const tug = page.locator(".prediction-feed-page--active .promise-tug-figures");
  await expect(tug).toBeVisible();
  const selectedTeam = tug.locator(choice === "WILL KEEP" ? ".promise-tug-team--keep" : ".promise-tug-team--break");
  const otherTeam = tug.locator(choice === "WILL KEEP" ? ".promise-tug-team--break" : ".promise-tug-team--keep");
  await expect(selectedTeam.locator(".promise-tug-person--base")).toHaveCount(1);
  await expect(otherTeam.locator(".promise-tug-person--base")).toHaveCount(1);
  const selectedBefore = await selectedTeam.locator(".promise-tug-person").count();
  const otherBefore = await otherTeam.locator(".promise-tug-person").count();
  await expect(tug.locator("..")).toHaveCSS("animation-name", "promiseSharedPull");
  await controls.evaluate((element) => {
    element.addEventListener("click", () => {
      const selection = element.querySelector(".text-card-votes__selection")!;
      const frames: { time: number; opacity: number; instant: string | null }[] = [];
      const start = performance.now();
      const sample = () => {
        frames.push({ time: performance.now() - start, opacity: Number(getComputedStyle(selection).opacity), instant: element.getAttribute("data-instant") });
        if (performance.now() - start < 400) requestAnimationFrame(sample);
        else element.setAttribute("data-motion-sample", JSON.stringify(frames));
      };
      requestAnimationFrame(sample);
    }, { once: true });
  });
  await controls.getByRole("button", { name: choice, exact: true }).tap();
  await expect(selectedTeam.locator(".promise-tug-person")).toHaveCount(selectedBefore + 1);
  await expect(otherTeam.locator(".promise-tug-person")).toHaveCount(otherBefore);
  await expect(controls).toHaveAttribute("data-motion-sample", /opacity/);
  const frames = JSON.parse((await controls.getAttribute("data-motion-sample"))!) as { time: number; opacity: number; instant: string }[];
  await testInfo.attach("confirmation-frames", { body: JSON.stringify(frames), contentType: "application/json" });
  const partial = frames.filter((frame) => frame.opacity > 0.05 && frame.opacity < 0.95);
  expect(partial.length).toBeGreaterThan(2);
  expect(partial.at(-1)!.time - partial[0].time).toBeGreaterThan(90);
  expect(frames.at(-1)!.opacity).toBe(1);
});
}

test("mobile vote hold cancels cleanly and never casts a release vote", async ({ page, context }, testInfo) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).tap();

  const card = page.locator('[data-preview-card-id="local-promise-tug-preview"]');
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator(".drama-card--promise")).toBeVisible();
  const controls = card.locator(".text-card-votes");
  const before = await controls.boundingBox();
  await controls.getByRole("button", { name: "WILL BREAK", exact: true }).tap();
  const selected = controls.getByRole("button", { name: "You think this is WILL BREAK", exact: true });
  await expect(selected).toBeVisible();
  await page.waitForTimeout(200);
  const after = await controls.boundingBox();
  expect(Math.abs(after!.height - before!.height)).toBeLessThan(1);
  expect(Math.abs(after!.y - before!.y)).toBeLessThan(1);

  const cdp = await context.newCDPSession(page);
  const point = await selected.boundingBox();
  const x = point!.x + point!.width / 2;
  const y = point!.y + point!.height / 2;
  const start = () => cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ x, y, id: 1 }],
  });
  const end = () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const modal = page.locator(".preview-card-dialog");

  // Release an intentional hold before its threshold: keep the vote and
  // reverse the progress, without opening the voter sheet.
  await start();
  await page.waitForTimeout(350);
  await expect(controls).toHaveAttribute("data-holding", "true");
  await end();
  await expect(controls).toHaveAttribute("data-holding", "false");
  await expect(selected).toBeVisible();
  await expect(modal).toHaveCount(0);

  // Moving the finger cancels the hold even if it stays down long enough.
  await start();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove", touchPoints: [{ x: x + 24, y, id: 1 }],
  });
  await page.waitForTimeout(760);
  await end();
  await expect(selected).toBeVisible();
  await expect(modal).toHaveCount(0);

  // Browser cancellation (e.g. taking over a scroll) cannot leave a timer armed.
  await start();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  await page.waitForTimeout(760);
  await expect(selected).toBeVisible();

  await start();
  await page.waitForTimeout(760);
  await expect(controls).toHaveAttribute("data-hold-complete", "true");
  await end();
  await expect(controls).toHaveAttribute("data-selected", "false");
  await expect(controls.getByRole("button", { name: "WILL KEEP", exact: true })).toBeVisible();
  await page.waitForTimeout(250);
  await expect(modal).toHaveCount(0);
  const restored = await controls.boundingBox();
  expect(Math.abs(restored!.height - before!.height)).toBeLessThan(1);
  expect(Math.abs(restored!.y - before!.y)).toBeLessThan(1);
  await page.screenshot({ path: testInfo.outputPath("vote-restored-mobile.png") });

  // A fresh tap after the completed hold must work; no timer-based suppression.
  await controls.getByRole("button", { name: "WILL KEEP", exact: true }).tap();
  await expect(controls.getByRole("button", { name: "You think this is WILL KEEP", exact: true })).toBeVisible();
  await controls.getByRole("button", { name: "You think this is WILL KEEP", exact: true }).tap();
  await expect(modal).toBeVisible();
  await modal.getByRole("button", { name: "Close preview panel" }).tap();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(controls.locator(".text-card-vote-emphasis").first()).toHaveCSS("animation-name", "none");
  await expect(controls.locator(".text-card-votes__selection")).toHaveCSS("transform", "none");
  await cdp.detach();
});
