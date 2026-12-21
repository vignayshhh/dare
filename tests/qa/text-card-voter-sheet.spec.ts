import { expect, test } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

test.beforeEach(async ({ page }) => {
  const devBadge = page.getByRole("button", { name: "Collapse issues badge", exact: true });
  await page.addLocatorHandler(devBadge, () => devBadge.click());
});

test("Play vote modal opens above navigation with vote and comment tabs", async ({ page }) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).click();

  const ids = ["local-promise-tug-preview", "local-prediction-card-preview", "local-deal-card-preview", "local-rumour-card-preview", "local-custom-card-preview"];
  for (let index = 0; index < ids.length; index += 1) {
    const card = page.locator(`[data-preview-card-id="${ids[index]}"]`);
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.evaluate((node) => node.closest(".prediction-feed-page")?.classList.contains("prediction-feed-page--active"))).toBe(true);
    if (index === 0) {
      await expect(card.locator(".play-vote-choice").first().locator(".text-card-vote-emphasis")).toHaveCSS("animation-play-state", "running");
      await expect(card.locator(".play-vote-choice").nth(1).locator(".text-card-vote-emphasis")).toHaveCSS("animation-delay", "-4s");
      await expect(card.locator(".play-vote-choice").first()).toHaveCSS("filter", "none");
      const underline = await card.locator(".play-vote-choice").first().evaluate((button) =>
        getComputedStyle(button, "::after").content);
      expect(underline).toBe("none");
    }
    await card.locator(".play-vote-choice").first().click();
    const selectedVote = card.getByRole("button", { name: /^You think this is / });
    await expect(selectedVote).toBeVisible();
    await expect(page.locator(".preview-card-dialog")).toHaveCount(0);
    await selectedVote.click();
    const voteModal = page.locator(".preview-card-dialog");
    await expect(voteModal).toBeVisible();
    await expect(voteModal.getByRole("tab")).toHaveCount(3);
    await expect(voteModal.getByRole("tab", { name: /Comments/ })).toBeVisible();
    const sheetLayer = await voteModal.evaluate((element) =>
      Number.parseInt(getComputedStyle(element.parentElement!).zIndex, 10));
    const navLayer = await page.locator('nav[aria-label="Primary navigation"]:visible')
      .evaluate((element) => Number.parseInt(getComputedStyle(element).zIndex, 10));
    expect(sheetLayer).toBeGreaterThan(navLayer);
    await voteModal.getByRole("button", { name: "Close preview panel" }).click();
    await expect(voteModal).toHaveCount(0);
  }
});

test("Truth preview vote opens the shared vote and comments modal", async ({ page }) => {
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).click();

  const truthCard = page.locator('[data-preview-card-id="local-truth-card-preview"]');
  await truthCard.scrollIntoViewIfNeeded();
  await expect.poll(() => truthCard.evaluate((node) => node.closest(".prediction-feed-page")?.classList.contains("prediction-feed-page--active"))).toBe(true);
  await expect(truthCard.locator(".truth-vote-btn .text-card-vote-emphasis")).toHaveCSS("animation-play-state", "running");
  await expect(truthCard.locator(".lie-vote-btn .text-card-vote-emphasis")).toHaveCSS("animation-delay", "-4s");
  const underline = await truthCard.locator(".truth-vote-btn").evaluate((button) =>
    getComputedStyle(button, "::after").content);
  expect(underline).toBe("none");
  await truthCard.locator(".truth-vote-btn").click();
  await expect(page.locator(".preview-card-dialog")).toHaveCount(0);
  await truthCard.getByRole("button", { name: "You think this is truth" }).click();
  await expect(page.locator(".preview-card-dialog")).toBeVisible();
  await expect(page.locator(".preview-card-dialog").getByRole("tab")).toHaveCount(3);
});
