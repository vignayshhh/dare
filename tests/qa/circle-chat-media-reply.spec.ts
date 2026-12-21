import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

// Isolated UI fixtures: storage and send RPCs are intercepted; no remote writes.
test('Circle photo selection, right-swipe reply, cancellation and retry context', async ({ page }) => {
  const imagePath = 'fixture-circle/fixture-user/photo.png';
  const photo = { id: '11111111-1111-4111-8111-111111111111', seq: 100, circle_id: 'fixture-circle', author_id: 'fixture-user', author_name: 'Maya', body: '', created_at: new Date().toISOString(), source_message_id: null, interaction_kind: null, interaction_id: null, status: null, image_path: imagePath };
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
  await page.route('**/rest/v1/circle_chat_messages?*', route => route.fulfill({ json: [photo] }));
  await page.route('**/storage/v1/object/sign/circle-chat-images/**', route => route.fulfill({ json: { signedURL: '/object/sign/circle-chat-images/qa-photo.png?token=mock' } }));
  await page.route('**/storage/v1/object/sign/circle-chat-images/qa-photo.png?*', route => route.fulfill({ contentType: 'image/png', body: png }));
  const sends: Record<string, unknown>[] = [];
  let failSend = true;
  await page.route('**/rest/v1/rpc/send_circle_chat_content', route => {
    const args = route.request().postDataJSON(); sends.push(args);
    return failSend ? route.abort() : route.fulfill({ json: { ...photo, id: args.p_id, seq: 101, body: args.p_body, image_path: args.p_image_path, reply_to_id: args.p_reply_to, reply_preview: args.p_reply_to ? photo : null } });
  });
  await signIn(page, 'A');
  await page.getByRole('button', { name: 'Messages', exact: true }).click();
  await page.locator('.circle-chat-entry').click();
  const message = page.locator(`[data-circle-message-id="${photo.id}"]`);
  await expect(message.locator('img')).toBeVisible();
  await message.scrollIntoViewIfNeeded();
  const input = page.getByLabel('Message your Circle');
  const touch = await page.context().newCDPSession(page);
  async function swipe(dx: number, dy: number) {
    await message.scrollIntoViewIfNeeded();
    const box = (await message.locator('.circle-message-photo').boundingBox())!;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 25, y: box.y + 30 }] });
    for (let step = 1; step <= 8; step++) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.x + 25 + dx * step / 8, y: box.y + 30 + dy * step / 8 }] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await swipe(20, 0);
  await expect(page.locator('.circle-reply-draft')).toHaveCount(0);
  await swipe(8, 75);
  await expect(page.locator('.circle-reply-draft')).toHaveCount(0);
  await swipe(95, 0);
  await expect(page.locator('.circle-reply-draft')).toContainText('Replying to Maya');
  await expect(page.locator('.circle-reply-draft img')).toBeVisible();
  await expect(input).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel reply' }).click();
  await expect(page.locator('.circle-reply-draft')).toHaveCount(0);
  // Long-press still opens the existing interaction panel, with a reply fallback.
  await message.scrollIntoViewIfNeeded();
  const holdBox = (await message.locator('.circle-message-photo').boundingBox())!;
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: holdBox.x + 30, y: holdBox.y + 30 }] });
  await expect(page.getByRole('dialog')).toBeVisible();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.getByRole('button', { name: 'Reply to message' }).click();
  await expect(page.locator('.circle-reply-draft')).toContainText('Replying to Maya');
  await page.getByRole('button', { name: 'Cancel reply' }).click();
  await swipe(95, 0);
  await input.fill('Love this photo');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Not sent · Retry' })).toBeVisible();
  expect(sends[0].p_reply_to).toBe(photo.id);
  failSend = false;
  await page.getByRole('button', { name: 'Not sent · Retry' }).click();
  await expect(page.locator('.circle-inline-reply')).toContainText('Maya');
  expect(sends[1]).toEqual(sends[0]);
  await page.getByLabel('Choose a photo').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByAltText('Photo ready to send')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send message', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Remove photo' }).click();
  await expect(page.getByAltText('Photo ready to send')).toHaveCount(0);
  await page.route('**/storage/v1/object/circle-chat-images/**', route => route.fulfill({ json: { Key: 'test' } }));
  await page.getByLabel('Choose a photo').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect.poll(() => sends.length).toBe(3);
  expect(sends[2].p_image_path).toMatch(/\.png$/);
  expect(sends[2].p_body).toBe('');
  await expect(page.getByAltText('Photo ready to send')).toHaveCount(0);
});
