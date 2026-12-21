import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('Circle chat showcase leads into matching Play cards and ends with jail reactions', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await signIn(page, 'A');
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });

  const openGroupChat = async () => {
    await page.locator('nav[aria-label="Primary navigation"]:visible')
      .getByRole('button', { name: 'Chats', exact: true })
      .evaluate((button: HTMLButtonElement) => button.click());
    await page.locator('.circle-chat-entry').click();
    await expect(page.locator('.circle-chat-feed')).toBeVisible();
    await expect(page.locator('[data-circle-message-id="demo-chat-prediction"]')).toHaveCount(1, { timeout: 25_000 });
  };

  await openGroupChat();
  const feed = page.locator('.circle-chat-feed');
  const ids = await feed.locator('[data-circle-message-id^="demo-chat-"]')
    .evaluateAll((items) => items.map((item) => item.getAttribute('data-circle-message-id')));
  expect(ids.indexOf('demo-chat-morning-check')).toBe(0);
  expect(ids.indexOf('demo-chat-rooftop')).toBe(13);
  expect(ids.indexOf('demo-chat-reel-found')).toBeGreaterThan(15);
  expect(ids.indexOf('demo-chat-reel-nope')).toBeLessThan(ids.indexOf('demo-chat-dare'));
  expect(ids.indexOf('demo-chat-dare')).toBeLessThan(ids.indexOf('demo-chat-prediction'));
  expect(ids.slice(ids.indexOf('demo-chat-reel-found'), ids.indexOf('demo-chat-dare'))).toEqual([
    'demo-chat-reel-found', 'demo-chat-towel', 'demo-chat-reel-nope',
  ]);
  expect(ids.slice(ids.indexOf('demo-chat-dare') + 1, ids.indexOf('demo-chat-prediction'))).toEqual([
    'demo-chat-dare-laugh', 'demo-chat-drafts', 'demo-chat-where', 'demo-chat-arrival-claim',
  ]);
  expect(ids.indexOf('demo-chat-arrival-claim')).toBeLessThan(ids.indexOf('demo-chat-prediction'));
  expect(ids.indexOf('demo-chat-bet')).toBeLessThan(ids.indexOf('demo-chat-deal'));
  expect(ids.indexOf('demo-chat-deal')).toBeLessThan(ids.indexOf('demo-chat-jail'));
  expect(ids.slice(ids.indexOf('demo-chat-jail') + 1)).toEqual([
    'demo-chat-jail-laugh-1', 'demo-chat-jail-laugh-2',
  ]);
  await expect(feed.locator('.chat-preview-item .chat-interaction-card')).toHaveCount(3);
  await expect(feed.locator('.chat-daily-activity.is-pulse-preview')).toHaveCount(1);
  await expect(feed.locator('[data-testid="circle-jail-demo"]')).toHaveCount(1);
  for (const card of await feed.locator('.chat-preview-item .chat-interaction-card').all()) {
    await expect(card).toHaveClass(/group-pulse-card/);
    await expect(card).toHaveCSS('background-color', 'rgb(13, 15, 16)');
    await expect(card.locator('.group-pulse-art > .chat-stickman-motion')).toHaveCount(1);
  }
  await feed.locator('[data-circle-message-id="demo-chat-rooftop"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/${testInfo.project.name}-chat-older-conversation.png` });
  await feed.locator('[data-circle-message-id="demo-chat-dare"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/${testInfo.project.name}-chat-play-dare.png` });
  await feed.locator('[data-circle-message-id="demo-chat-prediction"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/${testInfo.project.name}-chat-play-prediction.png` });
  await feed.locator('[data-circle-message-id="demo-chat-jail"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/${testInfo.project.name}-chat-play-jail.png` });

  await feed.locator('[data-circle-message-id="demo-chat-dare"] .chat-interaction-card').click();
  const dare = page.locator('[data-preview-id="local-dare-preview-sneha-reel"]');
  await expect(dare).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: `.tmp/${testInfo.project.name}-chat-linked-dare.png` });
  await openGroupChat();

  for (const [chatId, playId] of [
    ['demo-chat-prediction', 'local-chat-arrival-prediction-preview'],
    ['demo-chat-deal', 'local-chat-biryani-deal-preview'],
  ]) {
    await feed.locator(`[data-circle-message-id="${chatId}"] .chat-interaction-card`).click();
    const playCard = page.locator(`[data-play-card-id="${playId}"]`);
    await expect(playCard).toBeVisible({ timeout: 15_000 });
    await expect(playCard.locator('.prediction-feed-card-shell')).toBeVisible();
    await page.screenshot({ path: `.tmp/${testInfo.project.name}-${playId}.png` });
    if (chatId === 'demo-chat-prediction') {
      await playCard.locator('.text-card-subtitle').click();
      await expect(playCard.getByRole('tab', { name: 'Group chat' })).toBeVisible();
      await playCard.locator('.preview-source-link').click();
      await expect(page.locator('.circle-chat-screen:visible')).toBeVisible();
      await expect(page.locator('[data-circle-message-id="demo-chat-arrival-claim"]')).toBeVisible();
    } else {
      await openGroupChat();
    }
  }
});

test('Group Pulse cards reveal their matching group conversation', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await signIn(page, 'A');
  await page.addStyleTag({ content: 'nextjs-portal { display:none !important; }' });
  const feedNav = page.locator('nav[aria-label="Primary navigation"]:visible').getByRole('button', { name: 'Feed', exact: true });
  for (const index of [0, 1, 2, 3]) {
    if (!(await page.locator('.group-pulse-toggle').isVisible())) await feedNav.evaluate((button: HTMLButtonElement) => button.click());
    const toggle = page.locator('.group-pulse-toggle');
    if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
    const pulseCard = page.locator('.group-pulse-card').nth(index);
    const statement = (await pulseCard.locator('strong').textContent())?.trim() || '';
    await pulseCard.click();
    const card = index === 0 ? page.locator('.circle-chat-feed [data-daily-activity]') : page.locator('.circle-chat-feed .chat-interaction-card').filter({ hasText: statement });
    await expect(card).toBeVisible({ timeout: 25_000 });
    await expect(card).toBeInViewport();
    if (index === 0) {
      await expect(page.locator('[data-circle-message-id="demo-chat-morning-photo"]')).toHaveCount(1);
      await expect(page.locator('[data-circle-message-id="demo-chat-daily-reaction"]')).toHaveCount(1);
    }
    await page.screenshot({ path: `.tmp/${testInfo.project.name}-pulse-to-chat-${index}.png` });
    await page.getByRole('button', { name: 'Back to chats' }).click();
    await feedNav.evaluate((button: HTMLButtonElement) => button.click());
  }
});
