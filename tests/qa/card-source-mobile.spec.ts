import { expect, test } from '@playwright/test';
import { completeOnboardingIfShown, signIn } from './helpers';

test('Source labels, lazy previews, expiry and mobile layout', async ({ page }) => {
  test.setTimeout(90_000);
  const badge = page.getByRole('button', { name: 'Collapse issues badge', exact: true });
  await page.addLocatorHandler(badge, () => badge.evaluate(button => (button as HTMLButtonElement).click()));
  let circle = '';
  let previewReads = 0;
  let storyLive = false;
  let createdSource: { kind?: string; id?: string; thumbnail?: string } | undefined;
  await page.route('**/api/drama', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    createdSource = route.request().postDataJSON().sourceRef;
    await route.fulfill({ status: 400, json: { error: 'QA intercepted submission; nothing was published.' } });
  });
  const kinds = ['prediction', 'promise', 'deal', 'rumour', 'custom'] as const;
  const future = new Date(Date.now() + 7 * 86400000).toISOString();
  const author = { id: '90000000-0000-4000-8000-000000000001', name: 'Maya', username: 'maya', avatar: '' };
  await page.route('**/api/truth/feed**', async route => {
    circle = route.request().headers()['x-circle-id'] || circle;
    await route.fulfill({ json: { ok: true, truths: [{ id: '90000000-0000-4000-8000-000000000015', challengerId: author.id, receiverId: '90000000-0000-4000-8000-000000000002', challenger: { nickname: 'Maya', avatar: '' }, receiver: { nickname: 'Leo', avatar: '' }, question: 'Did you get the coffee?', answer: 'Yes, obviously.', state: 'APPROVED', createdAt: new Date().toISOString(), answeredAt: new Date().toISOString(), votingClosesAt: future, sourceRef: { kind: 'post', id: '90000000-0000-4000-8000-000000000025', circleId: circle } }] } });
  });
  await page.route('**/rest/v1/posts?**', async route => {
    const id = new URL(route.request().url()).searchParams.get('id')?.replace('eq.', '');
    if (!id?.startsWith('90000000')) return route.continue();
    await route.fulfill({ json: { id, author_id: author.id, content: 'The exact original coffee post.', created_at: new Date(Date.now() - 20 * 86400000).toISOString(), media_url: null, view_count: 0, likes_count: 0, comments_count: 0 } });
  });
  await page.route('**/rest/v1/profiles?**', async route => {
    if (new URL(route.request().url()).searchParams.get('id') !== `eq.${author.id}`) return route.continue();
    await route.fulfill({ json: { id: author.id, username: 'maya', display_name: 'Maya', avatar_url: '' } });
  });
  await page.route('**/rest/v1/stories?**', async route => {
    const id = new URL(route.request().url()).searchParams.get('id')?.replace('eq.', '');
    if (!id?.startsWith('90000000')) return route.continue();
    await route.fulfill({ json: { id, author_id: author.id, body: 'Coffee after the gym?', created_at: new Date().toISOString(), expires_at: future, visibility: 'FRIENDS', legacy_payload: { mediaUrl: '/avatars/darren-soft-menace.svg', mediaType: 'image' } } });
  });
  await page.route('**/rest/v1/circle_chat_messages?**', async route => {
    const params = new URL(route.request().url()).searchParams;
    const target = { id: '90000000-0000-4000-8000-000000000021', seq: 1, circle_id: circle, author_id: author.id, author_name: 'Maya', body: 'Coffee after the gym?', created_at: new Date(Date.now() - 20 * 86400000).toISOString(), interaction_kind: null, source_message_id: null };
    const latest = { ...target, id: '90000000-0000-4000-8000-000000000099', seq: 1000, body: 'The latest conversation.' };
    await route.fulfill({ json: params.get('id') ? target : params.get('seq')?.startsWith('lt.') ? [] : [latest] });
  });
  await page.route('**/api/drama/feed**', async route => {
    circle = route.request().headers()['x-circle-id'] || circle;
    const posts: Record<string, unknown[]> = { predictions: [], promises: [], deals: [], rumours: [], customs: [] };
    kinds.forEach((kind, index) => posts[kind === 'custom' ? 'customs' : kind + 's'].push({
      id: `90000000-0000-4000-8000-00000000001${index}`, sourceRef: { kind: index === 0 ? 'story' : index === 1 ? 'message' : 'post', id: `90000000-0000-4000-8000-00000000002${index}`, circleId: circle },
      poster: author, maker: author, creator: author, subject: { type: 'group', name: 'The crew' },
      createdAt: new Date().toISOString(), deadline: future, dueAt: future, resolutionDate: future, closesAt: future,
      text: 'The crew will make it on time.', promise: 'I’ll bring the coffee.', statement: 'The crew will make it on time.', event: 'Seven gym days', winOutcome: 'You buy coffee', loseOutcome: 'I buy coffee',
      ...(kind === 'deal' ? {
        event: 'Seven gym days. Show up before sunrise every morning and prove you actually made it.',
        winOutcome: 'You buy the entire crew breakfast after the last gym session, and you pick the place.',
        loseOutcome: 'I buy coffee for everyone after the final session, even if the challenge falls apart.',
      } : {}),
      votes: {}, voters: {}, comments: [], confirmations: [], status: 'open', scope: 'friends', audience: 'crew', targetLabel: 'the crew', choiceOneText: 'Absolutely', choiceTwoText: 'No chance',
    }));
    await route.fulfill({ json: { ok: true, ...posts } });
  });
  await page.route('**/rest/v1/rpc/get_card_source_preview', async route => {
    previewReads++;
    const id = route.request().postDataJSON().p_id as string;
    const index = Number(id.slice(-1));
    await route.fulfill({ json: { kind: index === 0 ? 'story' : index === 1 ? 'message' : 'post', id: `90000000-0000-4000-8000-00000000002${index}`, circleId: circle,
      author: 'Maya', body: 'Coffee after the gym?', createdAt: new Date(Date.now() - 2 * 86400000).toISOString(), expiresAt: storyLive ? future : new Date(Date.now() - 86400000).toISOString(), available: index !== 0 || storyLive } });
  });
  await signIn(page, 'A');
  await completeOnboardingIfShown(page);
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('.card-source-label:not([data-source-demo])')).toHaveCount(6);
  const demos = page.locator('.card-source-label[data-source-demo]');
  await expect(demos).toHaveCount(3);
  for (let index = 0; index < 3; index++) {
    await demos.nth(index).scrollIntoViewIfNeeded();
    const previewCard = demos.nth(index).locator('xpath=ancestor::*[contains(@class,"prediction-feed-page")][1]');
    const previewOptions = previewCard.getByRole('button', { name: 'Card options' });
    await expect(previewOptions).toHaveCount(1);
    const previewOptionsBox = await previewOptions.boundingBox();
    const previewHeadingBox = await previewCard.locator('.text-card-heading').boundingBox();
    expect(previewOptionsBox!.x + previewOptionsBox!.width).toBeLessThanOrEqual(previewHeadingBox!.x + previewHeadingBox!.width + 1);
    await expect(previewCard.locator('.text-card-heading time')).toHaveCount(0);
    await expect(previewOptions).toHaveCSS('border-top-width', '0px');
    await expect(demos.nth(index).locator('..')).toHaveClass(/text-card-subtitle/);
    await page.screenshot({ path: `.tmp/card-source-inline-${index}-${page.viewportSize()!.width}.png` });
    await demos.nth(index).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('PREVIEW EXAMPLE', { exact: true })).toBeVisible();
    await expect(dialog).toHaveCSS('opacity', '1');
    const photo = dialog.getByRole('img', { name: 'Original source preview' });
    if (await photo.count()) await expect.poll(() => photo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({ path: `.tmp/card-source-preview-${index}-${page.viewportSize()!.width}.png` });
    await dialog.getByRole('button', { name: 'Close source preview' }).click();
    await expect(dialog).toHaveCount(0);
  }
  expect(previewReads).toBe(0);
  const labels = page.locator('.card-source-label:not([data-source-demo])');
  for (let index = 0; index < 6; index++) {
    const label = labels.nth(index);
    await label.scrollIntoViewIfNeeded();
    const card = label.locator('xpath=ancestor::*[contains(@class,"prediction-feed-page")][1]');
    await expect(card).toBeVisible();
    await expect(card).not.toContainText('What your friends think');
    const options = card.getByRole('button', { name: 'Card options' });
    await expect(options).toHaveCount(1);
    const optionsBox = await options.boundingBox();
    const headingBox = await card.locator('.text-card-heading').boundingBox();
    expect(optionsBox!.x + optionsBox!.width).toBeLessThanOrEqual(headingBox!.x + headingBox!.width + 1);
    await expect(card.locator('.text-card-heading time')).toHaveCount(0);
    await options.click();
    const menu = card.getByRole('menu', { name: 'Card options' });
    await expect(menu).toBeVisible();
    if (await card.locator('.drama-card').count()) await expect(menu).toContainText('Add to Week Highlights');
    else await expect(menu).toContainText('View conversation');
    await options.click();
    if (await card.locator('.drama-card--deal').count()) {
      await expect(card.locator('.deal-stake-label').first()).toContainText(/If I w(?:in|on)/);
      await expect(card.locator('.deal-stake-label').last()).toContainText(/If I los[et]/);
      await expect(card.locator('.deal-stake-copy')).toHaveCount(2);
      const scroller = card.locator('.drama-card-inner');
      if (await scroller.evaluate(element => element.scrollHeight > element.clientHeight + 1)) {
        const scrollBox = await scroller.boundingBox();
        await page.mouse.move(scrollBox!.x + 38, scrollBox!.y + scrollBox!.height * 0.55);
        await page.mouse.wheel(0, 220);
        await expect.poll(() => scroller.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
        await scroller.evaluate(element => { element.scrollTop = 0; });
      } else {
        await expect(card.getByRole('button', { name: 'WILL HAPPEN', exact: true })).toBeVisible();
        await expect(card.getByRole('button', { name: "WON'T HAPPEN", exact: true })).toBeVisible();
      }
    }
    await card.screenshot({ path: `.tmp/card-source-layout-${index}-${page.viewportSize()!.width}.png` });
    await expect(label.locator('..')).toHaveClass(/text-card-subtitle/);
    const heading = label.locator('xpath=ancestor::header');
    await expect(heading.locator('time')).toHaveCount(0);
    const headingLayout = await heading.evaluate(element => {
      const parent = element.getBoundingClientRect();
      return Array.from(element.querySelectorAll('p, time, .card-source-label')).every(child => {
        const rect = child.getBoundingClientRect();
        return rect.left >= parent.left - 1 && rect.right <= parent.right + 1;
      });
    });
    expect(headingLayout).toBe(true);
    await label.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Coffee after the gym?', { exact: true }).last()).toBeVisible();
    expect(await dialog.evaluate(el => el.matches(':modal'))).toBe(true);
    const bounds = await dialog.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(12);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width - 12);
    if (await dialog.getByText('This story expired—ask your friends about it.').count()) {
      await expect(dialog.getByRole('button', { name: 'Expired story preview' })).toBeDisabled();
      await page.screenshot({ path: `.tmp/card-source-expired-${page.viewportSize()!.width}.png` });
    }
    await expect(dialog.locator('time')).not.toHaveText(/\d:\d/);
    await dialog.getByRole('button', { name: 'Close source preview' }).click();
    await expect(dialog).toHaveCount(0);
  }
  expect(previewReads).toBe(6);
  const card = page.locator('.prediction-feed-page').filter({ has: page.locator('.card-source-label') }).first();
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/card-source-card-${page.viewportSize()!.width}.png` });
  // No source should be invented for existing local standalone previews.
  await expect(page.locator('.prediction-feed-page').filter({ hasText: 'created a Custom' }).first().locator('.card-source-label')).toHaveCount(0);
  const postLabel = labels.filter({ hasText: /based on a post/i }).first();
  await postLabel.scrollIntoViewIfNeeded(); await postLabel.click();
  await page.getByRole('button', { name: 'Open original post', exact: true }).click();
  await expect(page.locator('[id^="feed-post-90000000"]')).toContainText('The exact original coffee post.');
  await expect(page.locator('[id^="feed-post-90000000"].source-target-highlight')).toBeVisible();
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole('button', { name: 'Play', exact: true }).click();
  const chatLabel = labels.filter({ hasText: /based on group chat/i });
  await chatLabel.scrollIntoViewIfNeeded(); await chatLabel.click();
  await page.getByRole('button', { name: 'Open original group chat message', exact: true }).click();
  await expect(page.locator('[data-circle-message-id="90000000-0000-4000-8000-000000000021"].source-target-highlight')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to latest messages' })).toBeVisible();
  await page.locator('.circle-chat-header button').first().click();
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole('button', { name: 'Play', exact: true }).click();
  storyLive = true;
  const storyLabel = labels.filter({ hasText: /based on a story/i });
  await storyLabel.scrollIntoViewIfNeeded(); await storyLabel.click();
  await page.getByRole('button', { name: 'Open original story', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Make a card from this story' })).toBeVisible();
  await page.getByRole('button', { name: 'Make a card from this story' }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Make a card' })).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Custom card', exact: true })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Custom card', exact: true }).click();
  await page.getByPlaceholder('Revanth is secretly Batman.').fill('Coffee is the best plan.');
  await page.getByPlaceholder('Obviously').fill('Yes');
  await page.getByPlaceholder('Delusional').fill('No');
  await page.getByRole('button', { name: 'Post Custom', exact: true }).click();
  await expect.poll(() => createdSource?.kind).toBe('story');
  expect(createdSource?.id).toBe('90000000-0000-4000-8000-000000000020');
  expect(createdSource?.thumbnail).toMatch(/^data:image\/jpeg;base64,/);
});
