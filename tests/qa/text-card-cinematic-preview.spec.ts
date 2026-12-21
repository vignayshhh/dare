import { mkdir } from "node:fs/promises";
import { expect, test, type Locator } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

const textPreviews = [
  ["promise", "I will finally book our Goa tickets."],
  ["prediction", "Arjun will cancel the Goa plan at the last minute."],
  ["deal", "Arjun makes it to the gym before 7 AM."],
  ["rumour", "Someone in our group has a secret crush."],
  ["custom", "One free weekend. Beach or mountains?"],
  ["truth", "What is your most chaotic habit?"],
] as const;

async function layoutMeasurements(card: Locator) {
  return card.evaluate((element) => {
    const cardBounds = element.getBoundingClientRect();
    const reel = element.closest(".prediction-reel");
    const reelBounds = reel?.getBoundingClientRect();
    const nav = Array.from(document.querySelectorAll('nav[aria-label="Primary navigation"]'))
      .find((node) => node.getBoundingClientRect().height > 0);
    const navTop = nav?.getBoundingClientRect().top ?? window.innerHeight;
    const nodes = Array.from(element.querySelectorAll<HTMLElement>(
      ".cinematic-declaration-copy, .text-card-declaration > p, .text-card-declaration > div, [data-truth-answer-text], .text-card-votes__choices .play-vote-choice",
    )).filter((node) => node.getBoundingClientRect().height > 0);
    const measured = nodes.map((node) => {
      const bounds = node.getBoundingClientRect();
      return {
        text: node.textContent?.trim(),
        fontSize: parseFloat(getComputedStyle(node).fontSize),
        left: bounds.left,
        right: bounds.right,
        top: bounds.top,
        bottom: bounds.bottom,
        horizontalOverflow: node.scrollWidth > node.clientWidth + 1,
      };
    });
    const visiblePages = reelBounds ? Array.from(reel!.querySelectorAll(".prediction-feed-page"))
      .filter((node) => {
        const bounds = node.getBoundingClientRect();
        return Math.min(bounds.bottom, reelBounds.bottom) - Math.max(bounds.top, reelBounds.top) > 8;
      }).length : 0;
    const declaration = element.querySelector(".cinematic-declaration-copy, .text-card-declaration > p");
    const declarationSection = element.querySelector<HTMLElement>("[data-cinematic-declaration]");
    const declarationCopy = declarationSection?.querySelector<HTMLElement>(".cinematic-declaration-copy");
    const declarationLastChild = declarationSection?.lastElementChild as HTMLElement | null;
    const declarationSpacing = declarationSection && declarationCopy && declarationLastChild ? {
      above: declarationCopy.getBoundingClientRect().top - declarationSection.getBoundingClientRect().top,
      below: declarationSection.getBoundingClientRect().bottom - declarationLastChild.getBoundingClientRect().bottom,
    } : null;
    const wrappedTitleWords: string[] = [];
    if (declaration) {
      // Overflow can be hidden without a scrollbar: inspect each rendered word,
      // not just paragraph width, so "mountain" / "s?" is caught as a failure.
      const walker = document.createTreeWalker(declaration, NodeFilter.SHOW_TEXT);
      let textNode: Node | null;
      while ((textNode = walker.nextNode())) {
        for (const match of (textNode.textContent ?? "").matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(textNode, match.index!);
          range.setEnd(textNode, match.index! + match[0].length);
          const rects = Array.from(range.getClientRects()).filter((rect) => rect.width > 0.5 && rect.height > 0.5);
          if (rects.some((rect) => Math.abs(rect.top - rects[0].top) > 2)) wrappedTitleWords.push(match[0]);
        }
      }
    }
    return {
      measured,
      declarationSpacing,
      wrappedTitleWords,
      cardHeight: cardBounds.height,
      contentInsideCard: measured.every((node) =>
        node.left >= cardBounds.left - 1 && node.right <= cardBounds.right + 1 &&
        node.top >= cardBounds.top - 1 && node.bottom <= cardBounds.bottom + 1),
      cardInsideViewport: cardBounds.top >= -1 && cardBounds.bottom <= navTop + 1,
      horizontalOverflow: measured.some((node) => node.horizontalOverflow) ||
        element.scrollWidth > element.clientWidth + 1,
      visiblePages,
    };
  });
}

test("cinematic text previews fit one card per mobile screen with the shared app font", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("mobile-"), "Mobile single-card preview layout.");
  test.setTimeout(120_000);
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.locator('nav[aria-label="Primary navigation"]:visible')
    .getByRole("button", { name: "Play", exact: true }).click();
  const main = page.locator(".pop-main-screen:visible");
  await expect(main.getByRole("heading", { name: "what your friends think", exact: true })).toBeVisible();
  await expect(main.locator(".pop-main-nav-header .pop-main-toggle")).toHaveCount(0);
  await expect(main.getByRole("button", { name: "Use original preview font" })).toHaveCount(0);
  await expect.poll(() => page.locator("body").evaluate((node) => getComputedStyle(node).fontFamily))
    .toContain("Cinematic Outfit");
  const previewCards = main.locator("[data-preview-card-id]");
  const previews = previewCards.locator("[data-cinematic-text-preview]");
  await expect(previews).toHaveCount(textPreviews.length + 3);
  await expect.poll(() => previews.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute("data-cinematic-text-preview")).sort()))
    .toEqual([...textPreviews.map(([kind]) => kind), "rumour", "custom", "deal"].sort());
  await page.evaluate(() => document.fonts.ready);
  await mkdir(".tmp/cinematic-text-previews", { recursive: true });

  const measurements: Record<string, Awaited<ReturnType<typeof layoutMeasurements>>> = {};
  for (const [kind, statement] of textPreviews) {
    const card = previewCards.locator(`[data-cinematic-text-preview="${kind}"]`).first();
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.evaluate((node) =>
      node.closest(".prediction-feed-page")?.classList.contains("prediction-feed-page--active")))
      .toBe(true);
    await expect.poll(() => card.evaluate((node) => {
      const reelPage = node.closest(".prediction-feed-page");
      return reelPage ? getComputedStyle(reelPage).opacity : null;
    })).toBe("1");
    const declaration = card.locator(kind === "truth" ? ".text-card-declaration > p" : ".cinematic-declaration-copy").first();
    await expect(declaration).toHaveText(statement);
    await expect(declaration).toHaveCSS("font-weight", "750");
    const setup = card.locator(".cinematic-declaration-setup");
    if (await setup.count()) {
      await expect(setup).toHaveCSS("font-size", await declaration.evaluate((node) => getComputedStyle(node).fontSize));
      await expect(setup).toHaveCSS("font-weight", "750");
    }
    await expect.poll(() => declaration.evaluate((node) => getComputedStyle(node).fontFamily))
      .toContain("Cinematic Outfit");
    expect(await declaration.evaluate(async () => {
      const faces = await document.fonts.load('900 32px "Cinematic Outfit"');
      return faces.some((face) => face.status === "loaded");
    }), "The bundled display font must load instead of silently using a system fallback").toBe(true);
    await expect(card.locator(".text-card-photo")).toHaveCount(0);
    const choices = card.locator(".text-card-votes__choices .play-vote-choice");
    await expect(choices).toHaveCount(2);
    for (const choice of await choices.all()) {
      await expect(choice).toBeVisible();
      await expect(choice).toHaveCSS("font-size", "15px");
      await expect(choice).toHaveCSS("font-weight", "750");
      await expect(choice).toHaveCSS("text-transform", "uppercase");
      await expect.poll(() => choice.evaluate((node) => getComputedStyle(node).fontFamily))
        .toContain("Cinematic Outfit");
    }
    if (kind !== "truth") {
      const percentages = await card.locator(".play-card-vote-summary .promise-tug-stage").evaluate((stage) =>
        Array.from(stage.nextElementSibling?.children ?? [], (node) => node.textContent?.trim() ?? "").join(" "));
      expect(percentages, `${kind} should show only percentages beneath the tug`)
        .toMatch(/^\d+% \d+%$/);
    }

    if (kind === "deal") {
      await expect(card.getByText("If I win", { exact: true })).toBeVisible();
      await expect(card.getByText("I buy him breakfast.", { exact: true })).toBeVisible();
      await expect(card.getByText("If I lose", { exact: true })).toBeVisible();
      await expect(card.getByText("He buys the crew coffee.", { exact: true })).toBeVisible();
      const stakeSizes = await card.locator(".deal-stake-copy").evaluateAll((nodes) =>
        nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
      expect(stakeSizes).toHaveLength(2);
      expect(Math.min(...stakeSizes), "Both Deal outcomes must remain comfortably readable").toBeGreaterThanOrEqual(18);
    }
    if (kind === "truth") {
      // The existing Truth front deliberately shows a suspense excerpt;
      // revealing the full reply navigates to its conversation.
      await expect(card.locator("[data-truth-answer-text]")).toHaveText("I say..");
      await expect(card.locator(".truth-preview-divider")).toBeVisible();
      await expect(card.locator(".truth-preview-reveal-hint")).toHaveText("Reveal full reply →");
      await expect(card.getByRole("button", { name: "Reveal full reply" })).toBeVisible();
    }

    await expect.poll(async () => {
      const result = await layoutMeasurements(card);
      return {
        contentInsideCard: result.contentInsideCard,
        cardInsideViewport: result.cardInsideViewport,
        horizontalOverflow: result.horizontalOverflow,
        wrappedTitleWords: result.wrappedTitleWords,
        visiblePages: result.visiblePages,
      };
    }, { message: `${kind} declaration, additional copy, and voting must fit the single-card viewport` })
      .toEqual({ contentInsideCard: true, cardInsideViewport: true, horizontalOverflow: false, wrappedTitleWords: [], visiblePages: 1 });
    measurements[kind] = await layoutMeasurements(card);
    await page.screenshot({ path: `.tmp/cinematic-text-previews/${info.project.name}-${kind}.png` });
  }

  const rumourTitle = measurements.rumour.measured.find((node) => node.text === textPreviews[3][1]);
  expect(rumourTitle).toBeDefined();
  for (const [kind, statement] of textPreviews.filter(([kind]) => kind !== "deal")) {
    const title = measurements[kind].measured.find((node) => node.text === statement);
    expect(title?.fontSize, `${kind} statement should match the Rumour statement size`)
      .toBe(rumourTitle!.fontSize);
  }
  const dealTitle = measurements.deal.measured.find((node) => node.text === textPreviews[2][1])!;
  expect(dealTitle.fontSize, "Deal statement should be slightly smaller to preserve room for both outcomes")
    .toBeGreaterThanOrEqual(rumourTitle!.fontSize * 0.8);
  expect(dealTitle.fontSize).toBeLessThan(rumourTitle!.fontSize);
  const promiseTitle = measurements.promise.measured.find((node) => node.text === textPreviews[0][1])!;
  expect(Math.abs(promiseTitle.top - rumourTitle!.top), "Promise should start near the Rumour declaration")
    .toBeLessThanOrEqual(35);
  expect(Math.abs(promiseTitle.bottom - rumourTitle!.bottom), "Promise should leave similar space below the declaration")
    .toBeLessThanOrEqual(35);
  for (const kind of ["promise", "prediction", "deal", "rumour", "custom"]) {
    const spacing = measurements[kind].declarationSpacing!;
    expect(spacing.above, `${kind} should leave room above its declaration`).toBeGreaterThan(0);
    expect(spacing.below, `${kind} should leave room below its declaration (allowing line-box rounding)`).toBeGreaterThan(-4);
    expect(spacing.below, `${kind} should balance the spare space around its text`).toBeLessThanOrEqual(spacing.above * 1.7 + 16);
  }
  for (const kind of ["promise", "prediction", "rumour", "custom", "deal"]) {
    const spacing = measurements[kind].declarationSpacing!;
    expect(Math.max(spacing.above, spacing.below),
      `${kind} should use the available title area instead of leaving broad empty bands`).toBeLessThan(70);
  }
  const truthGap = await previewCards.locator('[data-cinematic-text-preview="truth"]').evaluate((card) => {
    const question = card.querySelector(".text-card-declaration > p");
    const answer = card.querySelector(".pop-truth-answer-card");
    return question && answer ? answer.getBoundingClientRect().top - question.getBoundingClientRect().bottom : Infinity;
  });
  expect(truthGap, "Truth should keep its question and reply close together").toBeLessThan(90);
  const truthSpacing = await previewCards.locator('[data-cinematic-text-preview="truth"]').evaluate((card) => {
    const header = card.querySelector(".text-card-heading")!.getBoundingClientRect();
    const question = card.querySelector(".text-card-declaration > p")!.getBoundingClientRect();
    const answer = card.querySelector(".pop-truth-answer-card")!.getBoundingClientRect();
    const votes = card.querySelector(".pop-truth-vote-area")!.getBoundingClientRect();
    return { above: question.top - header.bottom, below: votes.top - answer.bottom };
  });
  expect(Math.max(truthSpacing.above, truthSpacing.below),
    "Truth should distribute spare height through its question-and-reply group").toBeLessThan(110);
  await previewCards.locator('[data-cinematic-text-preview="truth"]').getByRole("button", { name: "Reveal full reply" }).dispatchEvent("click");
  const truthConversation = page.locator(".truth-conversation-screen");
  await expect(truthConversation).toBeVisible();
  await expect.poll(() => truthConversation.evaluate((node) => getComputedStyle(node).opacity)).toBe("1");
  await expect(truthConversation).toHaveCSS("background-color", "rgb(11, 12, 13)");
  await expect(truthConversation.locator(".truth-conversation-question-bubble")).toHaveCSS("background-color", "rgb(17, 18, 20)");
  await expect(truthConversation.locator(".truth-conversation-question-accent")).toHaveCSS("color", "rgb(134, 239, 172)");
  await expect(truthConversation.locator(".truth-conversation-answer-bubble")).toBeVisible();
  await page.screenshot({ path: `.tmp/cinematic-text-previews/${info.project.name}-truth-conversation.png` });
  await truthConversation.getByRole("button", { name: "Back" }).click();
  await expect(truthConversation).toHaveCount(0);

  // Simulate varying user copy on the mounted preview. The fitter must respond
  // to text edits as well as viewport changes, including a single long word.
  const promiseCopy = previewCards.locator('[data-cinematic-text-preview="promise"] .cinematic-declaration-copy');
  await promiseCopy.scrollIntoViewIfNeeded();
  await expect.poll(() => promiseCopy.evaluate((node) =>
    node.closest(".prediction-feed-page")?.classList.contains("prediction-feed-page--active"))).toBe(true);
  const originalSize = await promiseCopy.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  await promiseCopy.evaluate((node) => { node.textContent = "I will go."; });
  await expect.poll(() => promiseCopy.evaluate((node) => parseFloat(getComputedStyle(node).fontSize)))
    .toBe(originalSize);
  await promiseCopy.evaluate((node) => {
    node.textContent = "I will organize the entire group and make sure everyone gets to the station before sunrise, even if the plans change twice and we have to find another place to stay.";
  });
  await expect.poll(() => promiseCopy.evaluate((node) => parseFloat(getComputedStyle(node).fontSize)))
    .toBe(originalSize);
  await promiseCopy.evaluate((node) => { node.textContent = "A supercalifragilisticexpialidociousadventure is happening this weekend."; });
  await expect.poll(() => promiseCopy.evaluate((node) => node.scrollWidth <= node.clientWidth + 1))
    .toBe(true);

  const dealCopy = previewCards.locator('[data-cinematic-text-preview="deal"] .cinematic-declaration-copy').first();
  await dealCopy.scrollIntoViewIfNeeded();
  await expect.poll(() => dealCopy.evaluate((node) =>
    node.closest(".prediction-feed-page")?.classList.contains("prediction-feed-page--active"))).toBe(true);
  const originalDealSize = await dealCopy.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  await dealCopy.evaluate((node) => {
    node.textContent = "Arjun makes it to the gym before seven every morning this week and brings the entire crew along for a workout after breakfast.";
  });
  await expect.poll(() => dealCopy.evaluate((node) => parseFloat(getComputedStyle(node).fontSize)))
    .toBeGreaterThanOrEqual(originalDealSize - 1);
  await expect.poll(() => dealCopy.evaluate((node) => {
    const section = node.closest<HTMLElement>("[data-cinematic-declaration]");
    return Boolean(section && node.clientHeight <= section.clientHeight && section.dataset.textOverflow === "false");
  })).toBe(true);

  const longStatement = "I will organize the whole group for the trip, make sure every friend reaches the station before sunrise, change the plans when the weather turns, find a place for breakfast, bring everyone home safely, and tell the full story afterwards.";
  await dealCopy.evaluate((node, value) => { node.textContent = value; }, longStatement);
  await expect.poll(() => dealCopy.getAttribute("data-truncated")).toBe("true");
  await expect(dealCopy).toHaveCSS("-webkit-line-clamp", "3");
  await dealCopy.dispatchEvent("click");
  await expect(page.getByRole("dialog", { name: "Full statement" })).toContainText(longStatement);
  await expect.poll(() => page.locator("[data-text-declaration-dialog]").evaluate((node) => getComputedStyle(node).opacity)).toBe("1");
  await page.screenshot({ path: `.tmp/cinematic-text-previews/${info.project.name}-full-statement.png` });
  await page.getByRole("button", { name: "Close full text" }).click();

  const longOutcome = "I buy breakfast for the entire crew at their favorite place, invite the friends who missed the workout, and keep the celebration going all morning long.";
  const winOutcome = previewCards.locator('[data-cinematic-text-preview="deal"] .deal-stake-outcome:first-child .deal-stake-copy').first();
  await winOutcome.evaluate((node, value) => { node.textContent = value; }, longOutcome);
  await expect.poll(() => winOutcome.getAttribute("data-truncated")).toBe("true");
  await winOutcome.dispatchEvent("click");
  await expect(page.getByRole("dialog", { name: "Full outcome" })).toContainText(longOutcome);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Standalone photo and media fixtures stay out of the rail. Preview flip
  // backs remain part of their text cards and never inherit front styling.
  await expect(main.locator(".media-first-play-card")).toHaveCount(0);
  for (const declaration of [
    "This crew will still be out at sunrise.",
    "I find the best midnight snack spot tonight.",
    "Someone planned a rooftop reunion without telling the group.",
    "I'll get the whole crew together again next month.",
    "Who owned the dance floor tonight?",
    "Who planned the surprise cake?",
  ]) {
    await expect(main.getByText(declaration, { exact: true })).toHaveCount(0);
  }
  const backs = previewCards.locator(".preview-text-card-flip-back");
  await expect(backs).toHaveCount(9);
  expect(await backs.evaluateAll((nodes) => nodes.some((node) =>
    Boolean(node.closest("[data-cinematic-text-preview]") || node.querySelector("[data-cinematic-text-preview], .cinematic-declaration-copy")))))
    .toBe(false);
  await info.attach("preview-layout-measurements", {
    body: JSON.stringify(measurements, null, 2),
    contentType: "application/json",
  });
});
