import { test, expect, type Locator } from '@playwright/test';
import { signIn } from './helpers';

test('received and preview messages open the interaction picker and creation screens', async ({ page }) => {
  await page.route('**/rest/v1/circle_chat_messages?*', route => route.fulfill({ json: [{
    id: '11111111-1111-4111-8111-111111111111', circle_id: 'fixture-circle',
    author_id: '22222222-2222-4222-8222-222222222222', author_name: 'Received friend',
    body: 'Someone should make the first toast.', seq: 1, created_at: new Date().toISOString(),
    source_message_id: null, interaction_kind: null, interaction_id: null, status: null,
  }] }));
  await signIn(page, 'A');
  await page.getByRole('button', { name: 'Chats', exact: true }).click();
  await page.locator('.circle-chat-entry').click();
  const touch = await page.context().newCDPSession(page);
  const picker = page.getByRole('dialog');
  async function hold(message: Locator) {
    await message.scrollIntoViewIfNeeded();
    const box = (await message.boundingBox())!;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 25, y: box.y + 20 }] });
    await expect(picker).toBeVisible();
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await hold(page.locator('[data-circle-message-id="11111111-1111-4111-8111-111111111111"] .chat-bubble'));
  await expect(picker).toContainText('Started with Received friend');
  await expect(picker.getByRole('button', { name: 'Dare Make them prove it' })).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Prediction Call it before it happens' })).toBeVisible();
  await picker.getByRole('button', { name: 'Close', exact: true }).click();

  await hold(page.locator('[data-circle-message-id="demo-chat-2"] .chat-bubble'));
  await expect(picker).toContainText('Preview message from Riya');
  await picker.getByRole('button', { name: 'Prediction Call it before it happens' }).click();
  await expect(page.locator('.prediction-create-screen')).toBeVisible();
  await expect(page.locator('.chat-source-quote')).toContainText('Arjun said five minutes. Again.');
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await hold(page.locator('[data-circle-message-id="demo-chat-1"] .chat-bubble'));
  await picker.getByRole('button', { name: 'Dare Make them prove it' }).click();
  await expect(page.locator('.create-interaction-screen')).toBeVisible();
  await expect(page.locator('.chat-source-quote')).toContainText('Preview message from Maya');
});
