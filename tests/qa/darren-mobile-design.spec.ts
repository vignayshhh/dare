import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("Darren uses the current mobile chat design and still replies", async ({ page }) => {
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Chats", exact: true }).click();
  await page.getByRole("button", { name: "Chat with Darren" }).click();

  const screen = page.locator(".darren-screen:visible");
  await expect(screen.locator("h1")).toContainText("Darren");
  await expect(screen.getByPlaceholder("Message Darren...")).toBeVisible();
  await expect(screen).toHaveCSS("background-color", "rgb(13, 14, 14)");
  await expect(screen.locator("..")).toHaveCSS("opacity", "1");
  await expect(screen.locator(".darren-typing")).toHaveCount(0, { timeout: 10_000 });
  await expect.poll(() => screen.locator(".darren-message-row.is-darren .darren-bubble").count()).toBeGreaterThan(0);
  await page.screenshot({ path: ".tmp/darren-mobile-design.png" });

  const repliesBefore = await screen.locator(".darren-message-row.is-darren .darren-bubble").count();
  await screen.getByPlaceholder("Message Darren...").fill("Give me a dare.");
  await screen.getByRole("button", { name: "Send" }).click();
  await expect(screen.getByText("Give me a dare.", { exact: true })).toBeVisible();
  await expect.poll(() => screen.locator(".darren-message-row.is-darren .darren-bubble").count(), { timeout: 10_000 }).toBeGreaterThan(repliesBefore);
  await page.screenshot({ path: ".tmp/darren-mobile-conversation.png" });
});
