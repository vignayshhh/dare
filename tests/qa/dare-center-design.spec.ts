import { expect, test, type Locator, type Page } from "@playwright/test";
import { signIn } from "./helpers";

const expectedLocations: Record<string, string> = {
  "Explore Truths": "diner", "Explore Friend Dares": "karaoke",
  "Explore Community Dares": "workout", "Explore Stories": "photobooth",
  "Explore Birthday Room": "birthday", "Explore Chat games": "gaming",
  "Explore Living identity": "dressing", "Explore My day": "bedroom",
  "Explore Multilike": "barber",
};

async function expectCinematicScene(center: Locator) {
  await expect(center.locator(".dc-how li")).toHaveCount(3);
  for (const text of await center.locator(".dc-how li p, .dc-body").all()) {
    expect(await text.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(20);
  }
  const figures = center.locator(".dc-scene .chat-stickman-motion");
  await expect(figures).toHaveCount(2);
  await expect(center.locator(".dc-scene .chat-stickman-head")).toHaveCount(2);
  await expect.poll(() => center.locator(".dc-detail img").evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await center.getByRole("button", { name: "Pause scene", exact: true }).click();
  for (const figure of await figures.all()) await expect(figure).toHaveAttribute("data-animated", "false");
  const overlap = await center.evaluate(element => {
    const heads = Array.from(element.querySelectorAll(".dc-scene .chat-stickman-head"), node => node.getBoundingClientRect());
    const labels = Array.from(element.querySelectorAll(".dc-example-quote, .dc-scene-reply"), node => node.getBoundingClientRect());
    const intersects = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    return heads.some(head => labels.some(label => intersects(head, label))) || intersects(heads[0], heads[1]);
  });
  expect(overlap).toBe(false);
  await center.getByRole("button", { name: "Play scene", exact: true }).click();
  for (const figure of await figures.all()) await expect(figure).toHaveAttribute("data-animated", "true");
}

async function expectNoHorizontalOverflow(page: Page, center: Locator) {
  expect(await center.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

async function expectLegibleButton(button: Locator) {
  const contrast = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    const luminance = (value: string) => {
      const channels = (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const foreground = luminance(style.color);
    const background = luminance(style.backgroundColor);
    const rgba = style.backgroundColor.match(/[\d.]+/g)?.map(Number);
    return {
      ratio: (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05),
      alpha: rgba?.length === 4 ? rgba[3] : 1,
    };
  });
  expect(contrast.alpha).toBe(1);
  expect(contrast.ratio).toBeGreaterThanOrEqual(4.5);
}

test("Dare Center discovery and every chapter remain readable and navigable", async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const wordmark = page.getByRole("button", { name: "Long press Dare to open Dare Center", exact: true });
  if (!(await wordmark.isVisible())) {
    await page.locator('nav[aria-label="Primary navigation"]:visible')
      .getByRole("button", { name: "Feed", exact: true }).click();
  }
  await wordmark.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Enter Dare Center?" });
  await expect(dialog).toBeVisible();
  await expectLegibleButton(dialog.getByRole("button", { name: "Enter center", exact: true }));
  await dialog.getByRole("button", { name: "Stay here", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await wordmark.dispatchEvent("contextmenu");
  await dialog.getByRole("button", { name: "Enter center", exact: true }).click();

  const center = page.locator(".dare-center-screen");
  await expect(center).toBeVisible();
  await expect(center.getByRole("heading", { name: "Dare Center", exact: true })).toBeVisible();
  await expectNoHorizontalOverflow(page, center);
  // Capture after the app overlay's entrance transition has finished.
  await page.waitForTimeout(500);
  await expect.poll(() => center.locator(".dc-featured img").evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await page.screenshot({ path: `.tmp/dare-center-cinematic/${testInfo.project.name}-hub.png` });

  const search = center.getByRole("searchbox", { name: "Find a feature", exact: true });
  const chapterButtons = center.getByRole("button", { name: /^Explore / });
  const names = await chapterButtons.evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")!));
  expect(names.length).toBeGreaterThanOrEqual(12);
  // Scroll lazy-loaded card artwork into view before asserting successful fetches.
  for (const [index, name] of names.entries()) {
    const card = center.getByRole("button", { name, exact: true });
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator("img").evaluateAll(images => images.length === 1 && images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    if (expectedLocations[name]) await expect(card.locator(".dc-cinema-backdrop")).toHaveAttribute("data-location", expectedLocations[name]);
    if ([1, 6, 12].includes(index)) await page.screenshot({ path: `.tmp/dare-center-cinematic/${testInfo.project.name}-hub-cards-${index}.png` });
  }
  for (const category of ["Start here", "Play", "Connect", "Discover"]) {
    await center.getByRole("button", { name: category, exact: true }).click();
    await expect(center.getByRole("button", { name: category, exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(await chapterButtons.count()).toBeGreaterThan(0);
    expect(await chapterButtons.count()).toBeLessThan(names.length);
    await expectNoHorizontalOverflow(page, center);
  }
  await center.getByRole("button", { name: "All", exact: true }).click();
  await search.fill("zzzz-no-such-feature");
  await expect(chapterButtons).toHaveCount(0);
  await center.getByRole("button", { name: "Clear search", exact: true }).first().click();
  await expect(search).toHaveValue("");
  await expect(chapterButtons).toHaveCount(names.length);
  await search.fill("dare");
  expect(await chapterButtons.count()).toBeGreaterThan(0);
  await search.fill("");

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [index, name] of names.entries()) {
    await center.getByRole("button", { name, exact: true }).click();
    await expect(center.getByRole("button", { name: "All features", exact: true }).first()).toBeVisible();
    const heading = center.locator("h2").first();
    await expect(heading).toBeVisible();
    const title = await heading.textContent();
    if (expectedLocations[name]) await expect(center.locator(".dc-detail > .dc-cinema-backdrop")).toHaveAttribute("data-location", expectedLocations[name]);
    await expectCinematicScene(center);
    await page.screenshot({ path: `.tmp/dare-center-cinematic/${testInfo.project.name}-chapter-${index + 1}-top.png` });
    if (name === "Explore Multilike") {
      const demoLike = center.getByRole("button", { name: "Try a demo like", exact: true });
      await demoLike.click();
      await expect(center.getByText("1 tap of appreciation", { exact: true })).toBeVisible();
      await demoLike.click();
      await expect(center.getByText("2 taps of appreciation", { exact: true })).toBeVisible();
    }
    if (name === "Explore Truths") {
      const truth = center.getByRole("button", { name: "Truth", exact: true });
      const lie = center.getByRole("button", { name: "Lie", exact: true });
      await truth.click();
      await expect(truth).toHaveAttribute("aria-pressed", "true");
      await lie.click();
      await expect(lie).toHaveAttribute("aria-pressed", "true");
      await expect(truth).toHaveAttribute("aria-pressed", "false");
      await expect(center.getByText("Lie picked. Demo only — no vote sent.", { exact: true })).toBeVisible();
    }
    const destination = center.getByTestId("dare-center-destination");
    await destination.scrollIntoViewIfNeeded();
    await expect(destination).toBeVisible();
    await expect(destination).toBeEnabled();
    await expectLegibleButton(destination);
    await expectNoHorizontalOverflow(page, center);
    await page.screenshot({ path: `.tmp/dare-center-cinematic/${testInfo.project.name}-chapter-${index + 1}-bottom.png` });
    const activeMotion = await center.evaluate((element) => element.getAnimations({ subtree: true }).filter((animation) => {
      const duration = animation.effect?.getComputedTiming().duration;
      return animation.playState === "running" && typeof duration === "number" && duration > 1;
    }).length);
    expect(activeMotion).toBe(0);
    if (index === 0) {
      await expect(center.getByRole("button", { name: "Previous feature", exact: true })).toBeDisabled();
      await center.getByRole("button", { name: "Next feature", exact: true }).click();
      await expect(heading).not.toHaveText(title || "");
      await center.getByRole("button", { name: "Previous feature", exact: true }).click();
      await expect(heading).toHaveText(title || "");
    }
    if (index === names.length - 1) {
      await expect(center.getByRole("button", { name: "Next feature", exact: true })).toBeDisabled();
    }
    await center.getByRole("button", { name: "All features", exact: true }).first().click();
    await expect(search).toBeVisible();
  }
});
