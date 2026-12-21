import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

test.use({ launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] }, permissions: ["camera", "microphone"] });

test("mobile truth and dare previews support review without posting", async ({ page }, info) => {
  const writes: string[] = [];
  page.on("request", (request) => { if (request.method() === "POST" && /\/api\/(truth|dares)|\/storage\/v1/.test(request.url())) writes.push(request.url()); });
  await page.goto("/response-preview");
  await page.getByRole("button", { name: "Answer Aanya’s truth" }).click();
  await expect(page.getByRole("heading", { name: "What is your most chaotic habit?" })).toBeVisible();
  await page.screenshot({ path: `.tmp/response-ui/${info.project.name}-truth.png` });
  await page.getByRole("textbox").fill("I set five alarms, then negotiate with every single one.");
  await page.getByRole("button", { name: "Review response" }).click();
  await page.screenshot({ path: `.tmp/response-ui/${info.project.name}-truth-review.png` });
  await page.getByRole("button", { name: "Send my truth" }).click();
  await expect(page.getByText("Preview complete. Nothing was posted.")).toBeVisible();
  await page.getByRole("button", { name: "Back to Activity" }).click();
  await page.getByRole("button", { name: "Respond to Rohan’s dare" }).click();
  await page.screenshot({ path: `.tmp/response-ui/${info.project.name}-dare-invite.png` });
  await page.getByRole("button", { name: "I’m in" }).click();
  await expect(page.getByRole("button", { name: /Open camera/ })).toBeVisible();
  await page.screenshot({ path: `.tmp/response-ui/${info.project.name}-dare-compose.png` });
  await expect.poll(() => page.locator(".play-response").evaluate((el) => el.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByLabel("Attach dare proof").setInputFiles({ name: "proof.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64") });
  await expect(page.getByAltText("Your dare proof, ready to review")).toBeVisible();
  await page.getByRole("button", { name: "Send proof" }).click();
  await expect(page.getByText("Dare, done.")).toBeVisible();
  expect(writes).toEqual([]);
});

test("camera and voice recordings can be reviewed and replaced", async ({ page }) => {
  await page.goto("/response-preview");
  await page.getByRole("button", { name: "Respond to Rohan’s dare" }).click();
  await page.getByRole("button", { name: "I’m in" }).click();
  await page.getByRole("button", { name: /Open camera/ }).click();
  await expect(page.getByRole("button", { name: "Take photo" })).toBeEnabled();
  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(page.getByAltText("Your dare proof, ready to review")).toBeVisible();
  await page.getByRole("button", { name: "Replace" }).click();
  await page.getByRole("button", { name: /Record voice/ }).click();
  await expect(page.getByRole("button", { name: "Start voice recording" })).toBeEnabled();
  await page.getByRole("button", { name: "Start voice recording" }).click();
  await expect(page.getByText("00:01", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.locator(".response-audio-preview audio")).toBeVisible();
  await page.getByRole("button", { name: "Replace" }).click();
  await page.getByRole("button", { name: /Open camera/ }).click();
  await page.getByRole("button", { name: "Video", exact: true }).click();
  await expect(page.getByRole("button", { name: "Start video recording" })).toBeEnabled();
  await page.getByRole("button", { name: "Start video recording" }).click();
  await expect(page.getByText("00:01", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.locator(".response-media video")).toBeVisible();
  await page.getByLabel("Choose video cover").setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64") });
  await expect(page.getByAltText("Video cover")).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("Received sample Answer and Respond rows open their response screens", async ({ page }) => {
  await signIn(page, "A");
  await page.getByRole("button", { name: "Notifications", exact: true }).click();
  await page.locator(".activity-screen").getByRole("button", { name: /^Play/ }).click();
  await page.getByRole("button", { name: /Aanya asked you a truth/ }).click();
  await expect(page.getByRole("heading", { name: "What is your most chaotic habit?" })).toBeVisible();
  await expect(page.getByText("Preview", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: /Rohan dared you to sing the chorus/ }).click();
  await expect(page.getByRole("heading", { name: "Sing the chorus in public." })).toBeVisible();
});
