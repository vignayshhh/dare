import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

test('mobile feed header and alternating story rail fit touch widths', async ({ page }) => {
  test.setTimeout(120000);
  await signIn(page, 'A');
  await page.addStyleTag({ content: 'nextjs-portal { display:none !important; }' });
  if (!(await page.locator('.feed-stickman-row').isVisible())) {
    await page.getByRole('button', { name: 'Feed', exact: true }).click();
  }
  const header = page.locator('.feed-main-header');
  await expect(page.locator('.feed-stickman-row')).toBeVisible();
  await expect(page.locator('.feed-stickman-skeleton')).toHaveCount(0, { timeout: 45000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const width = page.viewportSize()!.width;
  {
    const title = await header.locator('.feed-wordmark').boundingBox();
    const actions = await header.locator('.feed-header-actions').boundingBox();
    expect(title!.x).toBeLessThan(24);
    expect(title!.x + title!.width).toBeLessThan(actions!.x);
    expect(actions!.x + actions!.width).toBeLessThanOrEqual(width);
    await expect(header.locator('.feed-header-actions > button')).toHaveCount(2);
    for (const action of await header.locator('.feed-header-actions > button').all()) {
      const box = (await action.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    const rail = page.locator('.feed-stickman-row');
    const head = page.locator('.feed-stickman-item-top .chat-stickman-head').first();
    expect((await head.boundingBox())!.width).toBe(84);
    const railBox = (await rail.boundingBox())!;
    const lowerArms = page.locator('.feed-stickman-item-bottom .feed-story-arm');
    for (const arm of await lowerArms.all()) {
      const box = (await arm.boundingBox())!;
      expect(box.y + box.height).toBeLessThan(railBox.y + railBox.height - 2);
    }
    expect(await rail.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `.tmp/feed-header-rail-${width}.png` });
  }
  await header.getByRole('button', { name: 'Long press Dare to open Dare Center' }).press('Enter');
  await expect(page.getByText('Enter Dare Center?', { exact: true })).toBeVisible();
  const centerPrompt = page.getByRole('dialog', { name: 'Enter Dare Center?' });
  await expect(centerPrompt).toBeVisible();
  const enterCenter = centerPrompt.getByRole('button', { name: 'Enter center', exact: true });
  await expect(enterCenter).toHaveCSS('background-color', 'rgb(244, 246, 242)');
  await expect(enterCenter).toHaveCSS('color', 'rgb(17, 21, 21)');
  const promptBox = (await centerPrompt.boundingBox())!;
  expect(promptBox.x).toBeGreaterThanOrEqual(0);
  expect(promptBox.x + promptBox.width).toBeLessThanOrEqual(width);
  await page.getByRole('button', { name: 'Stay here', exact: true }).click();
  await page.getByRole('button', { name: 'Open your story', exact: true }).dispatchEvent('contextmenu');
  await expect(page.getByText('Choose your story type', { exact: true })).toBeVisible();
});
