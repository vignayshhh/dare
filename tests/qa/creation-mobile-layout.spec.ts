import { expect, test, type Page } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

async function openPicker(page: Page) {
  const create = page.getByLabel("Create", { exact: true });
  await expect(create).toBeVisible();
  await create.dispatchEvent("pointerdown", { pointerType: "touch" });
  await page.waitForTimeout(550);
  await create.dispatchEvent("pointerup", { pointerType: "touch" });
  await expect(page.getByRole("dialog", { name: "Choose center action" })).toBeVisible();
}

async function expectFormCanScroll(page: Page, heading: string | RegExp) {
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  const metrics = await page.locator(".interaction-flow-screen").evaluate((overlay) => {
    const candidates = Array.from(overlay.querySelectorAll<HTMLElement>(".dare-cinematic, .cv-create, .cp-create, .promise-create-screen, .deal-create-screen, .rumour-create-screen, .custom-create-screen, .create-community-dare-screen"));
    const scrollRoot = candidates.find((item) => item.scrollHeight > item.clientHeight + 2) || overlay as HTMLElement;
    const before = scrollRoot.scrollTop;
    scrollRoot.scrollTop = Math.min(1000, Math.max(0, scrollRoot.scrollHeight - scrollRoot.clientHeight));
    return {
      top: scrollRoot.scrollTop,
      before,
      height: scrollRoot.clientHeight,
      scrollHeight: scrollRoot.scrollHeight,
      viewport: window.innerHeight,
    };
  });
  expect(metrics.height).toBeLessThanOrEqual(metrics.viewport + 1);
  expect(metrics.scrollHeight).toBeGreaterThanOrEqual(metrics.height);
  if (metrics.scrollHeight > metrics.height + 2) expect(metrics.top).toBeGreaterThan(metrics.before);
}

test("mobile creation forms stay inside the viewport and scroll", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile-"), "Mobile viewport audit.");
  await signIn(page, "A");
  await completeOnboardingIfShown(page);

  await openPicker(page);
  await page.getByText("Give a Dare", { exact: true }).click();
  await page.getByText("Dare a Friend", { exact: true }).click();
  await expectFormCanScroll(page, "Give your friend a daring challenge to do.");
  await page.getByLabel("Go back").click();

  await openPicker(page);
  await page.getByText("Text Based Verdicts", { exact: true }).click();
  await page.getByText("Make Deal", { exact: true }).click();
  await expectFormCanScroll(page, "Shake on it");
});
