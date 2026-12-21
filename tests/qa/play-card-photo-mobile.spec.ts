import { expect, test } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

test.beforeEach(async ({ page }) => {
  // Keep this visual audit independent of the live QA Circle schema.
  await page.route("**/rest/v1/circles?**", (route) => route.fulfill({ json: [{
    id: "90000000-0000-4000-8000-000000000099", chat_epoch: 0, darren_enabled: false,
    owner_id: "90000000-0000-4000-8000-000000000001", name: "QA Circle", avatar: "",
    invite_permission: "owner", created_at: new Date().toISOString(), circle_members: [],
  }] }));
});

test("Play rail excludes local photo and media preview fixtures", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile-"), "Mobile preview audit.");
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Play", exact: true }).click();
  const main = page.locator(".pop-main-screen:visible");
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
});

test("every Play card composer offers an optional removable photo", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile-"), "Mobile flow only.");
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  for (const title of ["Ask a Truth", "Make Prediction", "Make Deal", "Drop a Rumour", "Make a Promise", "Custom Card"]) {
    if (!(await page.getByText("Text Based Verdicts", { exact: true }).isVisible().catch(() => false))) {
      await page.getByLabel("Create", { exact: true }).click();
    }
    await page.getByText("Text Based Verdicts", { exact: true }).click();
    await page.getByText(title, { exact: true }).click();
    const flow = page.locator(".interaction-flow-screen");
    await expect(flow.getByRole("button", { name: /Add a photo/ })).toBeVisible();
    if (title === "Ask a Truth") {
      await flow.getByLabel("Choose card photo file").setInputFiles({
        name: "tiny.png", mimeType: "image/png",
        buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9w3VYAAAAASUVORK5CYII=", "base64"),
      });
      await expect(flow.getByRole("img", { name: "Card photo preview" })).toBeVisible();
      await flow.getByRole("button", { name: "Remove card photo" }).click();
      await expect(flow.getByRole("button", { name: /Add a photo/ })).toBeVisible();
    }
    await flow.getByRole("button", { name: /Back|Go back/ }).first().click();
  }
});

test("mobile Play photo card preserves its declaration, photo and vote controls", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile-"), "Mobile layout only.");
  const future = new Date(Date.now() + 7 * 86400000).toISOString();
  const portraitPhoto = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="600"><rect width="300" height="600" fill="#557466"/><circle cx="150" cy="230" r="95" fill="#d6dfb3"/></svg>')}`;
  await page.route("**/api/truth/feed**", (route) => route.fulfill({ json: { ok: true, truths: [{
    id: "90000000-0000-4000-8000-000000000013",
    question: "Did you really plan the surprise?",
    answer: "I did. Ask the whole crew.",
    photoUrl: "/avatars/darren-soft-menace.svg",
    challengerId: "90000000-0000-4000-8000-000000000001",
    receiverId: "90000000-0000-4000-8000-000000000002",
    challenger: { nickname: "Maya", avatar: "" },
    receiver: { nickname: "Leo", avatar: "" },
    state: "ANSWERED", createdAt: new Date().toISOString(), votingClosesAt: future,
  }] } }));
  await page.route("**/api/drama/feed**", (route) => route.fulfill({ json: {
    ok: true,
    predictions: [{
      id: "90000000-0000-4000-8000-000000000011",
      text: "Maya will bring the whole crew together this weekend.",
      photoUrl: portraitPhoto,
      subject: { type: "group", name: "The crew" },
      deadline: future,
      createdAt: new Date().toISOString(),
      poster: { id: "90000000-0000-4000-8000-000000000001", name: "Maya", avatar: "" },
      votes: {}, voters: {}, comments: [],
    }], deals: [{
      id: "90000000-0000-4000-8000-000000000012",
      event: "Seven gym days. Show up before sunrise every morning.",
      photoUrl: "/avatars/darren-soft-menace.svg",
      winOutcome: "You buy the whole crew breakfast after the last session.",
      loseOutcome: "I buy coffee for everyone after the final session.",
      subject: { type: "group", name: "The crew" }, scope: "self",
      resolutionDate: future, createdAt: new Date().toISOString(),
      creator: { id: "90000000-0000-4000-8000-000000000001", name: "Maya", avatar: "" },
      votes: {}, voters: {}, confirmations: [],
    }], rumours: [], promises: [], customs: [],
  } }));
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Play", exact: true }).click();
  const card = page.locator(".drama-card--prediction").filter({ hasText: "Maya will bring the whole crew together this weekend." }).first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  await expect(card.getByText("Maya will bring the whole crew together this weekend.")).toBeVisible();
  await expect(card.getByRole("button", { name: "Open card photo" })).toBeVisible();
  await expect(card.getByText("What your friends think")).toHaveCount(0);
  await expect.poll(() => card.locator(".text-card-photo img").evaluate((image: HTMLImageElement) => getComputedStyle(image).objectFit)).toBe("contain");
  const bounds = await card.evaluate((node) => {
    const photo = node.querySelector('[aria-label="Open card photo"]')!.getBoundingClientRect();
    const vote = node.querySelector(".play-card-vote-summary")!.getBoundingClientRect();
    const outer = node.getBoundingClientRect();
    return { photoHeight: photo.height, photoBottom: photo.bottom, voteTop: vote.top, voteBottom: vote.bottom, outerBottom: outer.bottom };
  });
  expect(bounds.photoHeight).toBeGreaterThanOrEqual(140);
  expect(bounds.photoBottom).toBeLessThan(bounds.voteTop);
  expect(bounds.voteBottom).toBeLessThanOrEqual(bounds.outerBottom + 1);
  await page.screenshot({ path: `.tmp/play-card-photo-mobile-${page.viewportSize()!.width}.png` });
  await card.getByRole("button", { name: "Open card photo" }).click();
  await expect(page.getByRole("dialog", { name: "Card photo" })).toBeVisible();
  await page.getByRole("button", { name: "Close photo" }).click();
  const deal = page.locator(".drama-card--deal").filter({ hasText: "Seven gym days" }).first();
  await deal.scrollIntoViewIfNeeded();
  await expect(deal.getByRole("button", { name: "Open card photo" })).toBeVisible();
  await expect(deal.locator(".deal-stake-label")).toHaveCount(2);
  await expect(deal.getByText("What your friends think")).toHaveCount(0);
  const dealBounds = await deal.evaluate((node) => {
    const photo = node.querySelector(".text-card-photo")!.getBoundingClientRect();
    const vote = node.querySelector(".play-card-vote-summary")!.getBoundingClientRect();
    return { photoBottom: photo.bottom, voteTop: vote.top };
  });
  expect(dealBounds.photoBottom).toBeLessThan(dealBounds.voteTop);
});
