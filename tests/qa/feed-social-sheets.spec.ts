import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("sample feed like and comment controls open matching mobile sheets", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display:none !important; }" });
  if ((await page.locator(".feed-photo-preview").count()) === 0) {
    await page.getByRole("button", { name: "Feed", exact: true }).click();
  }
  const post = page.locator(".feed-photo-preview").first();
  const viewportWidth = page.viewportSize()!.width;

  await post.getByRole("button", { name: /liked 17 times/i }).click();
  const likes = page.getByRole("dialog", { name: "Likes for Maya's post" });
  await expect(likes).toBeVisible();
  await expect(likes.locator(".feed-preview-social-sheet")).toHaveCSS("background-color", "rgb(13, 15, 16)");
  expect((await likes.locator(".feed-preview-social-sheet").boundingBox())!.width).toBeGreaterThanOrEqual(viewportWidth - 2);
  await likes.getByRole("button", { name: "Close sheet" }).click();

  await post.getByRole("button", { name: "Open comments" }).click();
  const comments = page.getByRole("dialog", { name: "Comments for Maya's post" });
  await expect(comments).toBeVisible();
  await comments.getByRole("textbox", { name: "Write a comment" }).fill("What a night!");
  await comments.getByRole("button", { name: "Post comment" }).click();
  await expect(comments.getByText("What a night!")).toBeVisible();
  await comments.getByRole("button", { name: "Close sheet" }).click();

  await expect(post.getByRole("button", { name: "Share to DM" })).toHaveCount(0);
});
