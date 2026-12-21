import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("Darren opens from the chat header and the Circle row stays neutral", async ({ page }) => {
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const chats = page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Chats", exact: true });
  await chats.evaluate((button: HTMLButtonElement) => button.click());

  const list = page.locator(".chat-inbox-screen:visible");
  await expect(list).toBeVisible();
  await expect(list.getByRole("button", { name: "Invite alerts" })).toHaveCount(0);
  const darren = list.locator(".chat-inbox-header").getByRole("button", { name: "Chat with Darren" });
  await expect(darren).toBeVisible();
  await expect(darren.locator(".chat-darren-avatar")).toBeVisible();
  await expect(list.locator(".chat-inbox-header").getByRole("button", { name: "Community dare hub" })).toHaveCount(0);
  await expect(list.getByRole("button", { name: "Darren AI" })).toHaveCount(0);
  const circle = list.locator(".circle-chat-entry");
  await expect(circle).toBeVisible();
  await expect(circle).toHaveCSS("background-color", "rgba(255, 255, 255, 0.035)");

  const width = page.viewportSize()?.width;
  await page.screenshot({ path: `.tmp/chat-list-header-${width}.png` });
  await darren.click();
  await expect(list).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "Darren", exact: true })).toBeVisible();
});

test("empty direct inbox uses the current chat design and offers a start action", async ({ page }) => {
  await page.route("**/rest/v1/rpc/get_inbox_page_v2*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [], nextCursor: null, hasMore: false }) }),
  );
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Chats", exact: true }).click();

  const list = page.locator(".chat-inbox-screen:visible");
  await expect(list.getByRole("heading", { name: "quiet in here." })).toBeVisible();
  await expect(list.locator(".chat-empty-art")).toBeVisible();
  await expect(list.locator("..")).toHaveCSS("opacity", "1");
  const listBox = await list.boundingBox();
  for (const target of [list.locator(".chat-empty-art"), list.locator(".chat-inbox-empty h2"), list.locator(".chat-empty-cta")]) {
    const box = await target.boundingBox();
    expect(box && listBox && Math.abs(box.x + box.width / 2 - (listBox.x + listBox.width / 2))).toBeLessThan(5);
  }
  await page.screenshot({ path: ".tmp/chat-list-empty-mobile.png" });
  await list.getByRole("button", { name: "Start a chat" }).click();
  await expect(page.getByRole("dialog", { name: "Start New Chat" })).toBeVisible();
});
