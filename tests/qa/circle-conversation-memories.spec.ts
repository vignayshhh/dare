import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

const firstId = "11111111-1111-4111-8111-111111111111";
const secondId = "33333333-3333-4333-8333-333333333333";

test("saves a selected group chat exchange into a new mixed collection", async ({ page }) => {
  let savedPayload: Record<string, unknown> | null = null;
  let reacted = false;
  await page.route("**/rest/v1/circle_chat_messages?*", route => route.fulfill({ json: [
    { id: firstId, circle_id: "fixture-circle", author_id: "22222222-2222-4222-8222-222222222222", author_name: "Maya", body: "We said one drink.", seq: 1, created_at: "2026-10-24T13:30:00.000Z", source_message_id: null, interaction_kind: null, interaction_id: null, status: null },
    { id: secondId, circle_id: "fixture-circle", author_id: "22222222-2222-4222-8222-222222222222", author_name: "Maya", body: "And then we stayed until sunrise.", seq: 2, created_at: "2026-10-24T13:32:00.000Z", source_message_id: null, interaction_kind: null, interaction_id: null, status: null },
  ] }));
  await page.route("**/rest/v1/rpc/list_circle_memory_albums", route => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/list_circle_memory_conversations", route => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/circle_chat_reactions?*", route => route.fulfill({ json: reacted ? [{ message_id: firstId, user_id: "22222222-2222-4222-8222-222222222222", emoji: "😂" }] : [] }));
  await page.route("**/rest/v1/rpc/toggle_circle_chat_reaction", route => { reacted = true; return route.fulfill({ status: 204, body: "" }); });
  await page.route("**/rest/v1/rpc/save_circle_memory_conversation", route => {
    savedPayload = route.request().postDataJSON() as Record<string, unknown>;
    return route.fulfill({ status: 200, contentType: "application/json", body: '"44444444-4444-4444-8444-444444444444"' });
  });

  await signIn(page, "A");
  await page.getByRole("button", { name: "Chats", exact: true }).click();
  await page.locator(".circle-chat-entry").click();
  const first = page.locator(`[data-circle-message-id="${firstId}"] .chat-bubble`);
  await first.scrollIntoViewIfNeeded();
  await first.click({ button: "right" });
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("button", { name: "Save to Memories" })).toBeVisible();
  await menu.getByRole("button", { name: "Save to Memories" }).click();
  await expect(page.getByRole("toolbar", { name: "Save selected messages" })).toContainText("1 selected");
  await page.locator(`[data-circle-message-id="${secondId}"] .chat-bubble`).click();
  await expect(page.getByRole("toolbar", { name: "Save selected messages" })).toContainText("2 selected");
  await page.getByRole("toolbar", { name: "Save selected messages" }).getByRole("button", { name: "Save", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Save to Memories" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: /Save to a Collection/ }).click();
  await sheet.getByRole("button", { name: "Create a new collection" }).click();
  await sheet.getByPlaceholder("The Great Movie Argument").fill("Legendary Conversations");
  await page.screenshot({ path: "work/memory-save-mobile-390.png" });
  await sheet.getByRole("button", { name: "Create collection & save" }).click();
  await expect(page.getByRole("status")).toContainText("Saved to Collection.");
  expect(savedPayload).toMatchObject({
    p_kind: "conversation",
    p_new_album_title: "Legendary Conversations",
    p_message_ids: [firstId, secondId],
  });
  await first.click({ button: "right" });
  await page.getByRole("dialog").getByRole("button", { name: "React" }).click();
  await page.getByRole("button", { name: "React 😂" }).click();
  await expect(page.locator(`[data-circle-message-id="${firstId}"] .circle-message-reactions`)).toContainText("😂");
});

test("shows an Inside Joke with live messages and a transparent unavailable state", async ({ page }) => {
  await signIn(page, "A");
  let circleId = "";
  const jokeId = "55555555-5555-4555-8555-555555555555";
  const authorId = "22222222-2222-4222-8222-222222222222";
  const date = "2026-10-24T13:30:00.000Z";
  await page.route("**/rest/v1/rpc/list_circle_memory_albums", route => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/rpc/list_circle_memory_conversations", route => {
    const request = route.request().postDataJSON() as { p_circle: string };
    circleId = request.p_circle;
    return route.fulfill({ json: [{
      id: jokeId, circle_id: circleId, album_id: null, kind: "inside_joke",
      title: "The Great 2 AM Promise", description: "Nobody remembered by morning.",
      creator_id: authorId, created_at: date, updated_at: date,
      message_count: 2, first_at: date, last_at: date,
      preview: [{ id: firstId, author_id: authorId, author_name: "Maya", body: "We said one drink.", image_path: null, reply_preview: null, interaction_kind: null, created_at: date, original_created_at: date, original_seq: 1 }],
    }] });
  });
  await page.route("**/rest/v1/circle_memory_conversations?*", route => route.fulfill({ json: {
    id: jokeId, circle_id: circleId, album_id: null, kind: "inside_joke",
    title: "The Great 2 AM Promise", description: "Nobody remembered by morning.",
    creator_id: authorId, created_at: date, updated_at: date,
  } }));
  await page.route("**/rest/v1/circle_memory_message_refs?*", route => route.request().method() === "HEAD"
    ? route.fulfill({ status: 200, headers: { "content-range": "0-1/2" } })
    : route.fulfill({ json: [
      { id: "66666666-6666-4666-8666-666666666666", message_id: firstId, original_seq: 1, original_created_at: date, added_by: authorId },
      { id: "77777777-7777-4777-8777-777777777777", message_id: null, original_seq: 2, original_created_at: date, added_by: authorId },
    ] }));
  await page.route("**/rest/v1/circle_memory_conversation_posts?*", route => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/circle_chat_messages?*", route => route.fulfill({ json: [{
    id: firstId, circle_id: circleId, author_id: authorId, author_name: "Maya",
    body: "We said one drink.", image_path: null, reply_preview: null, interaction_kind: null,
    seq: 1, created_at: date,
  }] }));

  await page.getByRole("button", { name: "Circle", exact: true }).click();
  await page.locator(".circle-v2").getByRole("button", { name: "View all memories" }).click();
  const region = page.getByRole("region", { name: "memories" });
  await expect(region.getByRole("heading", { name: "Inside Jokes" })).toBeVisible();
  await expect(region.getByRole("button", { name: /The Great 2 AM Promise/ })).toContainText("We said one drink.");
  await region.getByRole("button", { name: /The Great 2 AM Promise/ }).click();
  const viewer = page.getByRole("dialog", { name: "Saved conversation" });
  await expect(viewer).toContainText("We said one drink.");
  await expect(viewer).toContainText("This original message was deleted or is no longer accessible.");
  await expect(viewer.getByRole("button", { name: "Open in chat" })).toBeVisible();
  await page.screenshot({ path: "work/inside-joke-mobile-390.png" });
});

test("Friend Circle shows separate message collection and inside joke preview rows", async ({ page }) => {
  const albumId = "88888888-8888-4888-8888-888888888888";
  const conversationId = "99999999-9999-4999-8999-999999999999";
  const jokeId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const authorId = "22222222-2222-4222-8222-222222222222";
  const date = "2026-10-24T13:30:00.000Z";
  let circleId = "";
  await page.route("**/rest/v1/rpc/list_circle_memory_albums", route => {
    circleId = (route.request().postDataJSON() as { p_circle: string }).p_circle;
    return route.fulfill({ json: [{
      id: albumId, circle_id: circleId, creator_id: authorId,
      title: "Legendary Conversations", description: "The debates we kept",
      cover_post_id: null, fallback_post_id: null, visibility: "circle", contribution: "all",
      created_at: date, updated_at: date, item_count: 1,
    }] });
  });
  await page.route("**/rest/v1/rpc/list_circle_memory_conversations", route => {
    const request = route.request().postDataJSON() as { p_kind: string };
    const joke = request.p_kind === "inside_joke";
    return route.fulfill({ json: [{
      id: joke ? jokeId : conversationId, circle_id: circleId,
      album_id: joke ? null : albumId, kind: joke ? "inside_joke" : "conversation",
      title: joke ? "Bro Has a Plan" : "The Great Movie Argument",
      description: joke ? "He had no plan." : "An argument for the ages.",
      creator_id: authorId, created_at: date, updated_at: date,
      message_count: 2, first_at: date, last_at: date,
      preview: [{ id: firstId, author_id: authorId, author_name: "Maya", body: "I have a 17-slide presentation.", image_path: null, reply_preview: null, interaction_kind: null, created_at: date, original_created_at: date, original_seq: 1 }],
    }] });
  });
  await page.route("**/rest/v1/circle_memory_conversations?*", route => route.fulfill({ json: {
    id: route.request().url().includes(jokeId) ? jokeId : conversationId,
    circle_id: circleId, album_id: route.request().url().includes(jokeId) ? null : albumId,
    kind: route.request().url().includes(jokeId) ? "inside_joke" : "conversation",
    title: route.request().url().includes(jokeId) ? "Bro Has a Plan" : "The Great Movie Argument",
    description: "", creator_id: authorId, created_at: date, updated_at: date,
  } }));
  await page.route("**/rest/v1/circle_memory_message_refs?*", route => route.request().method() === "HEAD" ? route.fulfill({ status: 200, headers: { "content-range": "0-0/0" } }) : route.fulfill({ json: [] }));
  await page.route("**/rest/v1/circle_memory_conversation_posts?*", route => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/circle_memory_items?*", route => route.fulfill({ json: [] }));
  await page.route("**/rest/v1/posts?*", route => route.fulfill({ json: [] }));

  await signIn(page, "A");
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  const home = page.locator(".circle-v2");
  await expect(home.getByRole("heading", { name: "Message Collections" })).toBeVisible();
  await expect(home.getByRole("heading", { name: "Inside Jokes" })).toBeVisible();
  const collectionsRow = home.getByRole("region", { name: "Message Collections" });
  const jokesRow = home.getByRole("region", { name: "Inside Jokes" });
  await expect(collectionsRow.getByRole("button", { name: "Legendary Conversations", exact: true })).toContainText("I have a 17-slide presentation.");
  await expect(jokesRow.getByRole("button", { name: "Bro Has a Plan", exact: true })).toBeVisible();
  await expect(collectionsRow.locator(".circle-memory-home-media img").first()).toBeVisible();
  await expect(jokesRow.locator(".circle-memory-home-media img").first()).toBeVisible();
  await expect(collectionsRow.locator(".circle-memory-home-speaker img")).toHaveCount(0);
  await expect(jokesRow.locator(".circle-memory-home-speaker img")).toHaveCount(0);
  await collectionsRow.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "work/circle-memory-preview-rows-mobile-390.png", fullPage: true });
  await jokesRow.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "work/circle-inside-jokes-media-row-mobile-390.png", fullPage: true });

  await collectionsRow.getByRole("button", { name: "Legendary Conversations", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Saved conversation" })).toContainText("The Great Movie Argument");
  await page.getByRole("dialog", { name: "Saved conversation" }).getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Back to Circle" }).click();
  await page.getByRole("button", { name: "Back to Circle" }).click();
  await jokesRow.getByRole("button", { name: "Bro Has a Plan", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Saved conversation" })).toContainText("Bro Has a Plan");
});
