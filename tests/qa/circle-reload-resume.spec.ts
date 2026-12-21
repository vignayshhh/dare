import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("returning Circle members reach the mobile feed without the finding screen", async ({ page }) => {
  await signIn(page, "A");
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();
  const hasCircleCache = await page.evaluate(() =>
    Object.keys(localStorage).some((key) => key.startsWith("dare-circles-cache:")),
  );
  expect(hasCircleCache).toBe(true);

  let membershipRequests = 0;
  await page.route("**/rest/v1/circles?**", async (route) => {
    membershipRequests += 1;
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.addInitScript(() => {
    const state = window as Window & { sawFindingCircles?: boolean };
    state.sawFindingCircles = false;
    const checkFrame = () => {
      if (document.body?.innerText.includes("Finding your")) {
        state.sawFindingCircles = true;
      }
      requestAnimationFrame(checkFrame);
    };
    requestAnimationFrame(checkFrame);
  });

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as Window & { sawFindingCircles?: boolean }).sawFindingCircles)).toBe(false);
  await expect.poll(() => membershipRequests).toBeGreaterThan(0);
});
