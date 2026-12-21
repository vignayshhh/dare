import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("Friends Highlights shows swipeable preview cards on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile-"), "Mobile layout only.");
  await page.route("**/rest/v1/circles?**", (route) => route.fulfill({ json: [{
    id: "90000000-0000-4000-8000-000000000099",
    chat_epoch: 0,
    darren_enabled: false,
    owner_id: "90000000-0000-4000-8000-000000000001",
    name: "Friday Night Crew",
    avatar: "",
    invite_permission: "owner",
    created_at: new Date().toISOString(),
    circle_members: [],
  }] }));
  await signIn(page, "A");
  await page.getByRole("button", { name: "Circle", exact: true }).click();

  const section = page.getByRole("region", { name: "Friends Highlights" });
  await expect(section).toBeVisible();
  const cards = section.locator(".circle-friends-highlight-card");
  await expect(cards).toHaveCount(4);
  await expect(cards.first()).toContainText("Maya");
  await expect(cards.first()).toContainText("The rooftop had other ideas");
  await expect(cards.first()).toContainText("Circle chat · Preview");
  await expect(section.locator(".circle-friends-highlight-pagination button")).toHaveCount(4);
  await expect.poll(() => cards.first().locator(":scope > img").evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);

  await section.getByRole("button", { name: /View all/i }).click();
  const library = page.getByRole("dialog", { name: "Friends Highlights" });
  await expect(library).toBeVisible();
  await expect(library.locator(".circle-friends-highlight-card")).toHaveCount(4);
  await expect(library.getByRole("button", { name: "Preview highlight from Maya" })).toBeDisabled();
  await page.screenshot({ path: `.tmp/friends-highlights-${page.viewportSize()!.width}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
