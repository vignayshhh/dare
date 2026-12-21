import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('Circle preview conversation matches compact avatar and sender placement', async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, 'A');
  await page.getByRole('button', { name: 'Chats', exact: true }).click();
  await page.locator('.circle-chat-entry').click();
  const feed = page.locator('.circle-chat-feed');
  await expect(feed.locator('[data-circle-message-id="demo-chat-dare"]')).toBeAttached();
  await expect(feed.locator('[data-circle-message-id="demo-chat-prediction"]')).toBeAttached();
  await expect(feed.locator('[data-circle-message-id="demo-chat-6"]')).toContainText('I’m not doing that');
  await expect(feed.locator('.is-preview-right .chat-author, .is-mine .chat-author')).toHaveCount(0);
  await expect(feed.locator('[data-circle-message-id="demo-chat-4"] .chat-author')).toHaveCSS('color', 'rgb(170, 169, 173)');
  await expect(feed.locator('.chat-preview-avatar')).toHaveCount(4);
  await expect(feed.locator('.is-preview-right .chat-preview-avatar, .is-mine .chat-message-avatar')).toHaveCount(0);
  await expect(feed.locator('[data-circle-message-id="demo-chat-4"] .chat-preview-avatar')).toHaveCSS('width', '26px');
  const shortBubbleWidth = await feed.locator('[data-circle-message-id="demo-chat-4"]').evaluate((message) => {
    const sample = message.cloneNode(true) as HTMLElement;
    sample.removeAttribute('data-circle-message-id');
    sample.querySelector<HTMLElement>('.chat-author')!.textContent = 'A very long sender name';
    sample.querySelector<HTMLElement>('.chat-bubble > p')!.textContent = 'OK';
    sample.querySelector<HTMLElement>('.chat-bubble')!.style.removeProperty('width');
    message.after(sample);
    const width = sample.querySelector<HTMLElement>('.chat-bubble')!.getBoundingClientRect().width;
    sample.remove();
    return width;
  });
  expect(shortBubbleWidth).toBeLessThan(60);
  const fittedMessages = await feed.locator('.chat-preview-item .chat-bubble:has(> p)').evaluateAll((bubbles) => bubbles.map((element) => {
    const bubble = element as HTMLElement;
    const paragraph = bubble.querySelector('p')!;
    const text = paragraph.firstChild!;
    const readLines = () => {
      const lines: { top: number; text: string; right: number }[] = [];
      for (let index = 0; index < (text.textContent?.length || 0); index++) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const rect = range.getBoundingClientRect();
        const line = lines.find(item => Math.abs(item.top - rect.top) < 4);
        if (line) { line.text += text.textContent![index]; line.right = Math.max(line.right, rect.right); }
        else lines.push({ top: rect.top, text: text.textContent![index], right: rect.right });
      }
      return lines;
    };
    const fittedWidth = bubble.getBoundingClientRect().width;
    const fittedLines = readLines();
    const rightPadding = bubble.getBoundingClientRect().right - Math.max(...fittedLines.map(line => line.right));
    const fittedStyle = bubble.style.width;
    bubble.style.removeProperty('width');
    const naturalLines = readLines();
    const naturalWidth = bubble.getBoundingClientRect().width;
    bubble.style.width = fittedStyle;
    return {
      id: bubble.closest('[data-circle-message-id]')!.getAttribute('data-circle-message-id'),
      fittedLines: fittedLines.map(line => line.text), naturalLines: naturalLines.map(line => line.text),
      fittedWidth, naturalWidth, rightPadding,
    };
  }));
  for (const message of fittedMessages) {
    expect(message.fittedLines, `${message.id} keeps its original line breaks`).toEqual(message.naturalLines);
    expect(message.rightPadding, `${message.id} has only normal text padding plus pixel rounding`).toBeLessThanOrEqual(16);
  }
  const leo = fittedMessages.find(message => message.id === 'demo-chat-5')!;
  expect(leo.fittedWidth).toBeLessThan(leo.naturalWidth);
  expect(await feed.locator('[data-circle-message-id="demo-chat-4"]').evaluate((message) => {
    const author = message.querySelector<HTMLElement>('.chat-author');
    const bubble = message.querySelector<HTMLElement>('.chat-bubble');
    return Boolean(author && bubble && Math.abs(author.getBoundingClientRect().left - bubble.getBoundingClientRect().left - 8) < 1);
  })).toBe(true);
  await expect(feed.locator('[data-circle-message-id="demo-chat-dare"] .chat-card-source')).toContainText('FROM PRIYA');
  await expect(feed.locator('.chat-time')).toHaveCount(0);
  const linkedGap = await feed.evaluate((element) => {
    const bubble = element.querySelector<HTMLElement>('[data-circle-message-id="demo-chat-4"] .chat-bubble');
    const card = element.querySelector<HTMLElement>('[data-circle-message-id="demo-chat-dare"] .chat-interaction-card');
    return bubble && card ? card.getBoundingClientRect().top - bubble.getBoundingClientRect().bottom : Infinity;
  });
  expect(linkedGap).toBeGreaterThanOrEqual(10);
  expect(linkedGap).toBeLessThanOrEqual(16);
  await expect(feed.locator('[data-circle-message-id="demo-chat-prediction"] .chat-card-action')).toContainText('Make your call');
  await expect(feed.locator('[data-circle-message-id="demo-chat-prediction"] .chat-card-type')).toHaveCSS('color', 'rgb(81, 202, 255)');
  await expect(feed.locator('[data-circle-message-id="demo-chat-dare"] .chat-card-type')).toHaveCSS('color', 'rgb(255, 105, 98)');
  await expect(feed.locator('[data-circle-message-id="demo-chat-dare"] .chat-card-action')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await feed.locator('[data-circle-message-id="demo-chat-prediction"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/circle-chat-preview-${page.viewportSize()!.width}.png` });
  await feed.locator('[data-circle-message-id="demo-chat-5"]').evaluate(message => message.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `.tmp/circle-chat-leo-${page.viewportSize()!.width}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
