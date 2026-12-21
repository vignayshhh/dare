import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("paired scenes are opt in and animate the selected neighbours", async ({ page }) => {
  await signIn(page, "A");
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Chats", exact: true }).click();
  const rail = page.locator(".chat-inbox-screen:visible .chat-presence-rail");
  await expect(rail.getByRole("group", { name: "Choose a paired stickman animation" })).toHaveCount(0);
  await expect(rail.locator(".chat-presence-figure[data-pair-role]")).toHaveCount(0);
  const openPicker = async () => {
    await rail.getByRole("button", { name: /Set your status/ }).click();
    const dialog = page.getByRole("dialog", { name: "Choose your stickman status" });
    await dialog.getByRole("tab", { name: "Together" }).click();
    return dialog.getByRole("group", { name: "Choose a paired stickman animation" });
  };
  let picker = await openPicker();
  await expect(picker.getByRole("button", { name: "No pair scene" })).toHaveAttribute("aria-pressed", "true");

  await picker.getByRole("button", { name: "Rock toss" }).click();
  await expect(rail.locator('.chat-presence-figure[data-pair-scene="rock"][data-pair-role="0"]')).toHaveCount(1);
  await expect(rail.locator(".chat-pair-rock")).toHaveCSS("animation-name", "chatPairRockFly");
  await expect(rail.locator('.chat-presence-figure[data-pair-role="1"] .chat-stickman-head')).toHaveCSS("animation-name", "chatPairRockHead");
  await expect.poll(() => rail.evaluate((element) => element.getAnimations({ subtree: true })
    .filter((animation) => "animationName" in animation && String(animation.animationName).startsWith("chatPair"))
    .every((animation) => animation.playbackRate === 1))).toBe(true);

  picker = await openPicker();
  await picker.getByRole("button", { name: "Shoulder bump" }).click();
  await expect(rail.locator(".chat-pair-rock")).toHaveCount(0);
  await expect(rail.locator('.chat-presence-figure[data-pair-role="2"] .chat-stickman-motion')).toHaveCSS("animation-name", "chatPairBumpRight");

  picker = await openPicker();
  await picker.getByRole("button", { name: "Boop prank" }).click();
  await expect(rail.locator('.chat-presence-figure[data-pair-role="3"] .chat-stickman-motion')).toHaveCSS("animation-name", "chatPairBoopSurprise");
  picker = await openPicker();
  await picker.getByRole("button", { name: "Dance together" }).click();
  await expect(rail.locator('.chat-presence-figure[data-pair-role="4"] .chat-stickman-motion')).toHaveCSS("animation-name", "chatPairDanceRight");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(rail.locator(".chat-pair-dance-note")).toBeHidden();
});
