import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('Circle chat uses the compact photo header without the underline or Tonight copy', async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, 'A');
  await page.getByRole('button', { name: 'Chats', exact: true }).click();
  await page.locator('.circle-chat-entry').click();
  const header = page.locator('.circle-chat-header');
  await expect(header).toBeVisible();
  await expect(header.locator('.chat-room-avatar img')).toBeVisible();
  await expect(header.locator('.chat-header-copy small')).toContainText(/\d+ friends?/);
  await expect(header).not.toContainText('Tonight');
  const [headerBox, imageBox, nameBox, backBox] = await Promise.all([
    header.boundingBox(), header.locator('.chat-room-avatar').boundingBox(), header.locator('h1').boundingBox(), header.locator('.chat-header-back').boundingBox(),
  ]);
  expect(headerBox!.height).toBeGreaterThanOrEqual(90);
  expect(headerBox!.height).toBeLessThan(125);
  expect(imageBox!.width).toBeGreaterThanOrEqual(70);
  expect(imageBox!.width).toBeLessThanOrEqual(90);
  expect(backBox!.x + backBox!.width).toBeLessThan(nameBox!.x);
  expect(Math.abs(backBox!.y + backBox!.height / 2 - (nameBox!.y + nameBox!.height / 2))).toBeLessThan(13);
  expect(nameBox!.x + nameBox!.width).toBeLessThanOrEqual(imageBox!.x + 2);
  await header.screenshot({ path: `.tmp/circle-chat-header-${page.viewportSize()!.width}.png` });
});
