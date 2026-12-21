import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test.describe("mobile Play and Dares hierarchy", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, "A");
    // Emulate a notched phone. This catches accidental duplicate use of the
    // safe-area inset between stacked controls, which desktop emulation hides.
    await page.locator("html").evaluate((element) => {
      element.style.setProperty("--safe-area-top", "44px");
    });
    const playNav = page
      .locator('nav[aria-label="Primary navigation"]:visible')
      .getByRole("button", { name: "Play", exact: true });
    const feedNav = page
      .locator('nav[aria-label="Primary navigation"]:visible')
      .getByRole("button", { name: "Feed", exact: true });
    await expect(feedNav.locator("svg")).toHaveClass(/lucide-house/);
    await expect(playNav.locator("svg")).toHaveClass(/lucide-copy/);
    await expect(playNav).toBeVisible();
    // Trigger the app handler directly so Next.js' development issue badge
    // cannot intercept the pointer above the otherwise usable bottom nav.
    await playNav.evaluate((button: HTMLButtonElement) => button.click());
    await expect(page.locator(".pop-main-screen:visible")).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(400);
  });

  test("photo dare previews load and interactions stay local", async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const previewRequests: string[] = [];
    page.on("request", (request) => {
      if ((request.url() + (request.postData() || "")).includes("local-dare-preview-")) {
        previewRequests.push(request.url());
      }
    });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const main = page.locator(".pop-main-screen:visible");
    await expect(main).toHaveCSS("background-color", "rgb(9, 11, 12)");
    await expect(main.locator(".pop-main-nav-header")).toHaveCSS("background-color", "rgb(9, 11, 12)");
    await main.locator(".pop-main-toggle:visible").last()
      .getByRole("button", { name: "Dare", exact: true }).click();
    await expect(main).toHaveCSS("background-color", "rgb(9, 11, 12)");
    const previews = main.getByTestId("dare-preview-card");
    await expect(previews).toHaveCount(10);
    const darePrompts = [
      "Aditya, ask your crush out for coffee before Sunday.",
      "Varun, take everyone out for biryani this weekend.",
      "Divya, send a voice note apologising to everyone for saying \"5 mins, I'm coming\" when you haven't even started getting ready.",
      "Arjun, delete all your ex's photos and her contact number.",
      "Rahul, put your 10th standard hairstyle photo as your WhatsApp DP for 24 hours.",
      "Priya, send a voice note admitting that you have the worst taste in guys in this entire group.",
      "Karthik, go one full day without mentioning your gym, protein intake or how much you lifted.",
      "Sneha, recreate your most embarrassing Instagram reel from 2020 and post it in this group.",
      "Akash, let the group decide your Instagram bio for the next 48 hours.",
      "Vikram, don't send a single reel to this group for 24 hours.",
    ];
    for (let i = 0; i < 10; i++) {
      const card = previews.nth(i);
      await card.scrollIntoViewIfNeeded();
      await expect(card.locator(".dare-cover-action")).toHaveText(darePrompts[i]);
      await expect.poll(() => card.locator(".dare-cover-full-thumbnail img").evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
      )).toBe(true);
      await expect(card.getByText("Preview / mock photo", { exact: true })).toHaveCount(0);
    }
    const first = previews.first();
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator(".dare-cover-poster-strip")).toHaveCount(0);
    await expect(first.locator(".pop-dare-cover-card button")).toHaveCount(0);
    await expect(first.locator(".pop-dare-proof-card")).toHaveAttribute("inert", "");
    const titleIsAtBottom = await first.locator(".dare-cover-action").evaluate((title) => {
      const cover = title.closest(".pop-dare-cover-card")!;
      const a = title.getBoundingClientRect();
      const b = cover.getBoundingClientRect();
      return a.top > b.top + b.height * 0.5;
    });
    expect(titleIsAtBottom).toBe(true);
    await expect(first.getByText("Aditya, ask your crush out for coffee before Sunday.", { exact: true }).first()).toBeVisible();
    await expect(first.getByText("Aditya has been saying he'll ask them out since last month.", { exact: true })).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `.tmp/play-dares-ui/${testInfo.project.name}-photo-preview.png` });
    await first.locator(".pop-dare-cover-card").dblclick();
    // Controls are pre-rendered at opacity zero during the proof timer.
    // Wait for their actual interaction state before Playwright scrolls to them.
    await expect.poll(() => first.locator(".dare-real-btn").evaluate((button) => {
      const controls = button.parentElement?.parentElement;
      return controls && getComputedStyle(controls).pointerEvents === "auto"
        && Number(getComputedStyle(controls).opacity) === 1;
    }), { timeout: 18_000 }).toBe(true);
    await first.locator(".dare-real-btn").click();
    const confirmation = first.getByRole("button", { name: "You think this is Real", exact: true });
    await confirmation.click();
    // A preview vote can be reset and tried again without opening a live modal.
    await confirmation.click();
    await expect(first.locator(".dare-real-btn")).toBeVisible();
    await first.getByRole("button", { name: "Like dare proof", exact: true }).click();
    await expect(first.getByRole("button", { name: "Like dare proof", exact: true })).toHaveAttribute("aria-pressed", "true");
    expect(previewRequests).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `.tmp/play-dares-ui/${testInfo.project.name}-photo-proof-preview.png` });
  });

  for (const { name, id } of [
    { name: "Aditya", id: "aditya-coffee" },
    { name: "Varun", id: "varun-biryani" },
    { name: "Divya", id: "divya-five-minutes" },
  ]) {
    test(`${name}'s dare plays the supplied video after double tap`, async ({ page }, testInfo) => {
      test.setTimeout(60_000);
      await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
      const main = page.locator(".pop-main-screen:visible");
      await main.locator(".pop-main-toggle:visible").last()
        .getByRole("button", { name: "Dare", exact: true }).click();
      const card = main.locator(`[data-preview-id="local-dare-preview-${id}"]`);
      await card.scrollIntoViewIfNeeded();
      await expect(card.locator(".dare-cover-full-thumbnail img")).toHaveAttribute("src", `/images/dare-previews/${id}.webp`);
      await card.locator(".pop-dare-cover-card").dblclick();
      const video = card.locator(".pop-dare-proof-card video");
      await expect(video).toBeVisible();
      await expect(video).toHaveAttribute("src", `/videos/dare-previews/${id}.mp4`);
      await expect.poll(() => video.evaluate((element: HTMLVideoElement) =>
        element.videoWidth > 0 && !element.paused && element.currentTime > 0,
      ), { timeout: 15_000 }).toBe(true);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `.tmp/play-dares-ui/${testInfo.project.name}-${id}-video.png` });
    });
  }

  test("primary switch sits beside the compact Play and Dare filter menu", async ({ page }, testInfo) => {
    const mainScreen = page.locator(".pop-main-screen:visible");
    const primary = mainScreen.locator(".pop-main-toggle:visible").last();
    const slidingIndicator = primary.locator('span[aria-hidden="true"]');
    const primaryPlay = primary.locator("button:visible").filter({ hasText: /^Play$/ });
    const primaryDares = primary.locator("button:visible").filter({ hasText: /^Dares$/ });
    await expect(primary).toBeVisible();
    await expect(primaryPlay).toBeVisible();
    await expect(primaryDares).toBeVisible();
    await expect(slidingIndicator).toHaveClass(/duration-\[260ms\]/);
    await expect(slidingIndicator).toHaveClass(/translate-x-0/);

    const upcoming = mainScreen.getByRole("button", { name: "Upcoming", exact: true });
    const needsResult = mainScreen.getByRole("button", { name: "Needs result", exact: true });
    const completed = mainScreen.getByRole("button", { name: "Completed", exact: true });
    const playFilter = mainScreen.getByRole("button", { name: /Filter cards:/ });
    await expect(playFilter).toBeVisible();
    await expect(playFilter.locator("svg")).toBeVisible();
    await expect(upcoming).toHaveCount(0);
    await expect(needsResult).toHaveCount(0);
    await expect(completed).toHaveCount(0);

    await expect(primaryPlay).toHaveClass(/min-h-\[40px\]/);
    const playHierarchyIsCorrect = await mainScreen.evaluate((container) => {
      const primaryToggle = container.querySelector(".pop-main-toggle");
      const filter = container.querySelector<HTMLButtonElement>('button[aria-controls="play-dare-filter-menu"]');
      return Boolean(
        primaryToggle &&
          filter &&
          primaryToggle.parentElement === filter.parentElement &&
          getComputedStyle(filter).borderTopWidth === "0px" &&
          getComputedStyle(filter).backgroundColor === "rgba(0, 0, 0, 0)",
      );
    });
    expect(playHierarchyIsCorrect).toBe(true);
    await playFilter.click();
    await expect(upcoming).toBeVisible();
    await expect(needsResult).toBeVisible();
    await expect(completed).toBeVisible();
    await expect(upcoming).toHaveClass(/min-h-11/);
    await needsResult.click();
    await expect(needsResult).toHaveCount(0);
    await expect(playFilter).toHaveAttribute("aria-expanded", "false");
    await playFilter.click();
    await upcoming.click();
    const card = mainScreen.locator('.drama-card--promise:visible').first();
    if (await card.count()) {
      await expect.poll(async () => card.evaluate((element) => {
        const buttons = Array.from(element.querySelectorAll('button')).filter(
          (button) => button.textContent?.trim() === 'WILL KEEP' || button.textContent?.trim() === 'WILL BREAK',
        );
        if (buttons.length !== 2) return false;
        const cardBox = element.getBoundingClientRect();
        const bottom = Math.max(...buttons.map((button) => button.getBoundingClientRect().bottom));
        return bottom <= cardBox.bottom && cardBox.bottom - bottom < 32;
      })).toBe(true);
    }
    await page.screenshot({
      path: `.tmp/play-dares-ui/${testInfo.project.name}-play.png`,
      fullPage: false,
    });
    for (const category of ['rumour', 'custom', 'deal']) {
      const preview = mainScreen.locator(`.drama-card--${category}`).first();
      if (await preview.count()) {
        await preview.scrollIntoViewIfNeeded();
        if (category === 'deal') {
          const buttonBounds = await preview.evaluate((element) => {
            const bounds = element.getBoundingClientRect();
            const buttons = Array.from(element.querySelectorAll('.text-card-vote-button, .prediction-pressable'));
            return buttons.map((button) => {
              const rect = button.getBoundingClientRect();
              return { text: button.textContent, bottomGap: bounds.bottom - rect.bottom, leftGap: rect.left - bounds.left, rightGap: bounds.right - rect.right };
            });
          });
          expect(buttonBounds.length).toBeGreaterThan(0);
          for (const bounds of buttonBounds) {
            expect(bounds, bounds.text ?? undefined).toMatchObject({ bottomGap: expect.any(Number), leftGap: expect.any(Number), rightGap: expect.any(Number) });
            expect(bounds.bottomGap).toBeGreaterThanOrEqual(8);
            expect(bounds.leftGap).toBeGreaterThanOrEqual(0);
            expect(bounds.rightGap).toBeGreaterThanOrEqual(0);
          }
        }
        await page.screenshot({ path: `.tmp/play-dares-ui/${testInfo.project.name}-${category}.png` });
      }
    }

    const animationProbe = await primaryDares.evaluate(async (element) => {
      const button = element as HTMLButtonElement;
      const indicator = button.parentElement?.querySelector<HTMLElement>(
        'span[aria-hidden="true"]',
      );
      if (!indicator) throw new Error("Sliding indicator not found");
      const samples: number[] = [];
      const startedAt = performance.now();
      button.click();
      while (performance.now() - startedAt < 380) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        samples.push(indicator.getBoundingClientRect().x);
      }
      return { samples, stayedMounted: indicator.isConnected };
    });
    await expect(primary).toBeVisible();
    await expect(slidingIndicator).toHaveClass(/translate-x-full/);
    const startX = Math.min(...animationProbe.samples);
    const finalX = Math.max(...animationProbe.samples);
    expect(animationProbe.stayedMounted).toBe(true);
    expect(finalX - startX).toBeGreaterThan(100);
    expect(
      animationProbe.samples.some((x) => x > startX + 2 && x < finalX - 2),
    ).toBe(true);
    const friends = mainScreen.getByRole("button", { name: "friends", exact: true });
    const community = mainScreen.getByRole("button", { name: "community", exact: true });
    await expect(friends).toHaveCount(0);
    const dareFilter = mainScreen.getByRole("button", { name: /Filter Dares:/ });
    await expect(dareFilter.locator("svg")).toBeVisible();
    await dareFilter.click();
    await expect(friends).toBeVisible();
    await expect(community).toBeVisible();
    await expect(upcoming).toHaveCount(0);
    await community.click();
    await expect(community).toHaveCount(0);
    await dareFilter.click();
    await friends.click();
    await expect(mainScreen.getByText("Loading dares...", { exact: true })).not.toBeVisible({
      timeout: 15_000,
    });

    await expect(primaryDares).toHaveClass(/min-h-\[40px\]/);
    await page.screenshot({
      path: `.tmp/play-dares-ui/${testInfo.project.name}-dares.png`,
      fullPage: false,
    });
  });
});
