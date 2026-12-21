import { expect, test } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

test("Circle preview sections fit mobile and open their real views", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile-"), "Mobile layout only.");
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.goto("/?circlePreview=1", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Circle", exact: true }).click();

  const circle = page.locator(".circle-v2");
  await expect(circle).toBeVisible();
  for (const heading of ["What’s happening", "Coming up", "Collections", "Memories"]) {
    await expect(circle.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  await expect(circle.getByRole("heading", { name: "Friends’ highlights" })).toHaveCount(0);
  await expect(circle.locator(".circle-scene-reel-track")).toHaveCount(3);
  await expect(circle.locator(".circle-v2-compact-upcoming-grid .circle-v2-compact-upcoming-card")).toHaveCount(2);
  await expect(circle.locator(".circle-v2-collections-section .circle-v2-medium-card")).toHaveCount(2);
  await expect(circle.locator(".circle-v2-medium-reel")).toHaveCount(2);
  await expect(circle.locator(".circle-v2-preview-label, .circle-v2-preview-toggle")).toHaveCount(0);
  await expect(circle.locator(".circle-v2-section .circle-v2-eyebrow, .circle-v2-medium-category, .circle-v2-compact-upcoming-copy em")).toHaveCount(0);
  await expect(circle.getByRole("button", { name: "Make a plan", exact: true })).toBeVisible();
  await expect(circle.locator(".circle-media-preview-card")).toHaveCount(3);
  await expect.poll(() => circle.locator(".circle-media-preview-card img.circle-media-preview-photo").first().evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const [section, label] of [
    ["What’s happening", "happening"],
    ["Coming up", "upcoming"],
    ["Collections", "collections"],
    ["Memories", "memories"],
  ] as const) {
    await circle.getByRole("heading", { name: section, exact: true }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/circle-${label}-${testInfo.project.name}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await circle.locator(".circle-v2-archive-hero").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/circle-archive-${testInfo.project.name}.png` });

  await circle.getByRole("button", { name: "View all" }).first().click();
  await expect(circle.getByRole("region", { name: "happening" })).toBeVisible();
  await page.screenshot({ path: `test-results/circle-real-happening-${testInfo.project.name}.png` });
  await circle.getByRole("button", { name: "Back to Circle" }).click();
  await circle.getByRole("button", { name: "View all" }).nth(1).click();
  await expect(circle.getByRole("region", { name: "upcoming" })).toBeVisible();
  await page.screenshot({ path: `test-results/circle-real-upcoming-${testInfo.project.name}.png` });
  await circle.getByRole("button", { name: "Back to Circle" }).click();
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  await expect(page.locator(".circle-v2-preview-label, .circle-v2-preview-toggle")).toHaveCount(0);
  await expect(page.locator(".circle-v2-collections-section .circle-v2-medium-card")).toHaveCount(2);
  await expect(page.locator(".circle-v2-compact-upcoming-grid")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("real Circle activity uses media-first cards and keeps original actions", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Focused mobile media check.");
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  const now = new Date().toISOString();
  const future = new Date(Date.now() + 3 * 86_400_000).toISOString();
  await page.route("**/rest/v1/posts?**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (!params.has("circle_id") || !params.get("select")?.includes("metadata")) return route.continue();
    return route.fulfill({ json: [{ id: "90000000-0000-4000-8000-000000000071", author_id: "90000000-0000-4000-8000-000000000001", body: "Rooftop lights, questionable decisions", metadata: { media_url: "/images/circle/rooftop-plans.webp", media_type: "image" }, created_at: now }] });
  });
  await page.route("**/rest/v1/drama_posts?**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (!params.has("circle_id")) return route.continue();
    return route.fulfill({ json: [{ id: "90000000-0000-4000-8000-000000000072", creator_id: "90000000-0000-4000-8000-000000000001", kind: "prediction", payload: { text: "Will Mira actually make the train?", closesAt: future, subject: { type: "friend", id: "90000000-0000-4000-8000-000000000002" } }, resolution: null, resolved_at: null, created_at: now }] });
  });
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  const circle = page.locator(".circle-v2");
  const cards = circle.locator(".circle-v2-cinema-activity");
  await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(2);
  await expect(cards.filter({ hasText: "Rooftop lights, questionable decisions" }).locator("img").first()).toBeVisible();
  await expect(cards.filter({ hasText: "Will Mira actually make the train?" })).toBeVisible();
  await cards.filter({ hasText: "Rooftop lights, questionable decisions" }).evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: "test-results/circle-real-cinematic-cards-mobile-390.png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await circle.getByRole("button", { name: "Open Circle archive" }).click();
  await expect(circle.getByRole("region", { name: "archive" })).toBeVisible();
  await expect(circle.locator(".circle-v2-archive-media").filter({ hasText: "Rooftop lights, questionable decisions" })).toBeVisible();
  await page.screenshot({ path: "test-results/circle-real-media-archive-mobile-390.png" });
});

test("Circle scene reels advance while visible", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-390", "Focused reel timing check.");
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.goto("/?circlePreview=1", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  const reels = page.locator(".circle-scene-reel-track");
  await expect(reels).toHaveCount(3);
  for (const reel of [reels.nth(0), reels.nth(1), reels.nth(2)]) {
    await reel.evaluate((element) => { element.scrollIntoView({ block: "center" }); element.scrollLeft = 0; });
    await expect.poll(() => reel.evaluate((element) => element.scrollLeft), { timeout: 6500 }).toBeGreaterThan(30);
  }
});
