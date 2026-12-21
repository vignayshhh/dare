import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("evening preview opens a local day composer and restores the chat rail", async ({ page }) => {
  // UI-only compatibility with the QA database before its Darren migration.
  // Preserve real memberships; never mutate schema or production responses.
  await page.route("**/rest/v1/circles?*", async route => {
    const url = new URL(route.request().url());
    const select = url.searchParams.get("select");
    if (!select?.includes("darren_enabled")) return route.continue();
    url.searchParams.set("select", select.replace("darren_enabled,", ""));
    const response = await route.fetch({ url: url.toString() });
    await route.fulfill({ response });
  });
  await signIn(page, "A");
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Chats", exact: true }).click();
  const list = page.locator(".chat-inbox-screen:visible");
  const toggle = list.getByRole("button", { name: "Preview my day", exact: true });
  await expect(list.locator(".chat-presence-rail")).toBeVisible();
  await toggle.click();
  await expect(list.locator(".chat-day-scene")).toBeVisible();
  await expect(list.locator(".chat-presence-rail")).not.toBeVisible();
  await page.screenshot({ path: `.tmp/day-preview-rail-${page.viewportSize()?.width}.png` });
  await list.getByRole("button", { name: "Mixed", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "A mixed kind of day." });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox").fill("A long day, but dinner with my friends made it.");
  await dialog.getByRole("button", { name: "Friends", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Preview my update" })).toBeDisabled();
  const friend = dialog.getByRole("checkbox").first();
  if (await friend.count()) {
    await friend.check();
    await expect(dialog.getByRole("button", { name: "Preview my update" })).toBeEnabled();
  }
  await dialog.getByRole("button", { name: "My Circle", exact: true }).click();
  await dialog.getByRole("switch", { name: "Open to a chat" }).check();
  await expect(dialog.getByRole("switch")).toBeChecked();
  await page.screenshot({ path: `.tmp/day-preview-modal-${page.viewportSize()?.width}.png` });
  await dialog.getByRole("button", { name: "Preview my update" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(list.getByText(/Preview saved/)).toBeVisible();
  await list.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(dialog.getByRole("textbox")).toHaveValue("A long day, but dinner with my friends made it.");
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await toggle.click();
  await expect(list.locator(".chat-presence-rail")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
