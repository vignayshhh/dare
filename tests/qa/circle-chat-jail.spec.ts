import { test, expect, type Page } from '@playwright/test';
import { signIn } from './helpers';

// Real QA authentication/member reads; jail and chat writes are intercepted.
// Server enforcement is tested separately in the PGlite jail regression suite.
type JailCase = {
  id: string; circle_id: string; creator_id: string; target_id: string;
  source_message_id: string; reason: string; status: 'open' | 'jailed' | 'dismissed';
  eligible_ids: string[]; votes: Record<string, boolean>; created_at: string;
  closes_at: string; resolved_at: string | null; sentenced_until: string | null;
};
type Member = { user_id: string; profiles: { display_name: string; username: string; avatar_url: string } };
type Circle = { id: string; circle_members: Member[] };
const sourceId = '11111111-1111-4111-8111-111111111111';
const caseId = '33333333-3333-4333-8333-333333333333';

async function setup(page: Page) {
  let circles: Circle[] = [];
  let viewerId = '';
  let current: JailCase | null = null;
  let messageRows: Record<string, unknown>[] = [];
  const creates: Record<string, unknown>[] = [];
  const votes: Record<string, unknown>[] = [];
  page.on('response', async response => {
    if (response.url().includes('/auth/v1/token')) {
      const body = await response.json().catch(() => null);
      viewerId = body?.user?.id || viewerId;
    }
  });
  await page.route('**/rest/v1/circles?*', async route => {
    const response = await route.fetch();
    circles = await response.json();
    await route.fulfill({ response });
  });
  await page.route('**/rest/v1/circle_chat_messages?*', route => route.fulfill({ json: messageRows }));
  await page.route('**/rest/v1/circle_jail_cases?*', route => route.fulfill({ json: current ? [current] : [] }));
  await page.route('**/rest/v1/rpc/create_circle_jail_case', route => {
    const args = route.request().postDataJSON(); creates.push(args);
    current = {
      id: args.p_id, circle_id: args.p_circle, creator_id: viewerId, target_id: args.p_target,
      source_message_id: args.p_source, reason: args.p_reason, status: 'open',
      eligible_ids: circle.circle_members.map(m => m.user_id), votes: {},
      created_at: new Date().toISOString(), closes_at: new Date(Date.now() + 86400000).toISOString(),
      resolved_at: null, sentenced_until: null,
    };
    messageRows.push({ ...messageRows[0], id: '55555555-5555-4555-8555-555555555555',
      seq: 101, author_id: viewerId, source_message_id: sourceId, interaction_kind: 'jail',
      interaction_id: current.id, status: 'open', body: current.reason });
    return route.fulfill({ json: current });
  });
  await page.route('**/rest/v1/rpc/vote_circle_jail_case', route => {
    const args = route.request().postDataJSON(); votes.push(args);
    current = { ...current!, votes: { ...current!.votes, [viewerId]: args.p_guilty } };
    return route.fulfill({ json: current });
  });
  // No accidental remote chat writes during fixture-based QA.
  await page.route('**/rest/v1/rpc/send_circle_chat*', route => route.abort());
  await signIn(page, 'A');
  // The local Next development launcher covers the bottom-left mobile nav.
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await expect.poll(() => circles.length).toBeGreaterThan(0);
  await expect.poll(() => viewerId).not.toBe('');
  const circle = circles[0];
  const target = circle.circle_members.find(m => m.user_id !== viewerId)!;
  expect(target, 'QA Circle needs another actual member').toBeTruthy();
  const targetName = target.profiles.display_name || target.profiles.username;
  messageRows = [{ id: sourceId, circle_id: circle.id, author_id: target.user_id, author_name: targetName,
    body: 'I ate the last slice. No regrets.', seq: 100, created_at: new Date().toISOString(),
    source_message_id: null, interaction_kind: null, interaction_id: null, status: null }];
  async function refresh() { await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); }
  async function openChat() {
    await page.getByRole('button', { name: 'Messages', exact: true }).click();
    await page.locator('.circle-chat-entry').click();
    await expect(page.locator(`[data-circle-message-id="${sourceId}"]`)).toBeVisible({ timeout: 25000 });
  }
  function makeCase(targetId = target.user_id, status: JailCase['status'] = 'jailed', until = Date.now() + 3600000) {
    current = { id: caseId, circle_id: circle.id, creator_id: viewerId, target_id: targetId,
      source_message_id: sourceId, reason: 'I ate the last slice. No regrets.', status,
      eligible_ids: circle.circle_members.map(m => m.user_id), votes: Object.fromEntries(circle.circle_members.map(m => [m.user_id, true])),
      created_at: new Date().toISOString(), closes_at: new Date(Date.now() + 86400000).toISOString(),
      resolved_at: status === 'jailed' ? new Date().toISOString() : null,
      sentenced_until: status === 'jailed' ? new Date(until).toISOString() : null };
    return current;
  }
  return { openChat, refresh, makeCase, creates, votes, targetName, target, viewerId,
    setCase: (value: JailCase) => { current = value; }, getCase: () => current!,
    addIncoming: () => { messageRows.push({ ...messageRows[0], id: '44444444-4444-4444-8444-444444444444', seq: 102, body: 'We can still talk while you are in jail.' }); } };
}

async function holdSource(page: Page) {
  const message = page.locator(`[data-circle-message-id="${sourceId}"] .chat-bubble`);
  await message.scrollIntoViewIfNeeded();
  const box = (await message.boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 25, y: box.y + 20 }] });
  await expect(page.getByRole('dialog')).toBeVisible();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test('mobile received-message jail action, target stickman, both votes and connected Events jail', async ({ page }) => {
  test.setTimeout(90000);
  const fixture = await setup(page);
  await fixture.openChat();
  await holdSource(page);
  await page.getByRole('dialog').getByRole('button', { name: /Send to jail/ }).click();
  const card = page.getByTestId('circle-jail-card');
  await expect(card).toBeVisible();
  expect(fixture.creates[0]).toMatchObject({ p_source: sourceId, p_target: fixture.target.user_id });
  await expect(card.locator('.court-stickman')).toContainText(fixture.targetName);
  await expect(card.locator('.court-stickman-inner')).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `.tmp/circle-jail-mobile-${page.viewportSize()!.width}-card.png` });
  await card.getByRole('button', { name: 'Send', exact: true }).click();
  await expect.poll(() => fixture.votes.length).toBe(1);
  expect(fixture.votes[0].p_guilty).toBe(true);
  await card.getByRole('button', { name: 'Forgive', exact: true }).click();
  await expect.poll(() => fixture.votes.length).toBe(2);
  expect(fixture.votes[1].p_guilty).toBe(false);
  // Simulate server majority result; the DB suite verifies the threshold itself.
  const sentenced = { ...fixture.getCase(), status: 'jailed' as const, resolved_at: new Date().toISOString(), sentenced_until: new Date(Date.now() + 3600000).toISOString() };
  fixture.setCase(sentenced);
  await fixture.refresh();
  await expect(card).toContainText(/in Circle jail/i);
  await noOverflow(page);
  await holdSource(page);
  await page.getByRole('dialog').getByRole('button', { name: /Send to jail/ }).click();
  await expect(page.getByText(/already in jail.*wait/i)).toBeVisible();
  expect(fixture.creates).toHaveLength(1);
  await page.getByRole('button', { name: 'Back to chats', exact: true }).click();
  // Home is reached through the center navigation's long-press shortcut.
  const create = page.locator('.dare-bottom-nav-button[aria-label="Create"]');
  await create.dispatchEvent('pointerdown', { pointerType: 'touch', button: 0 });
  await expect(page.getByRole('button', { name: 'Home', exact: true })).toBeVisible();
  await create.dispatchEvent('pointerup', { pointerType: 'touch', button: 0 });
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: /Open event rooms/i }).click();
  await expect(page.getByRole('button', { name: `${fixture.targetName} is in jail`, exact: true })).toBeVisible();
  await page.getByRole('button', { name: `${fixture.targetName} is in jail`, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Leave jail', exact: true })).toBeVisible();
  await expect(page.locator('.jail-stamp')).toContainText('1 Hour');
  await expect(page.locator('.jail-stamp')).toContainText('can read incoming Circle messages and vote');
  await expect(page.locator('.jail-stamp')).not.toBeVisible({ timeout: 6000 });
  await expect(page.locator('.court-stickman').filter({ hasText: fixture.targetName }).first()).toBeVisible();
  await page.screenshot({ path: `.tmp/circle-jail-mobile-${page.viewportSize()!.width}-room.png` });
  await noOverflow(page);
});

test('mobile inmate stays read-only, sees messages and regains composer at expiry', async ({ page }) => {
  test.setTimeout(90000);
  const fixture = await setup(page);
  fixture.makeCase(fixture.viewerId);
  await fixture.openChat();
  await fixture.refresh();
  await expect(page.getByTestId('circle-jail-muted')).toBeVisible();
  await expect(page.getByLabel('Message your Circle')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Attach photo', exact: true })).toBeDisabled();
  await expect(page.locator(`[data-circle-message-id="${sourceId}"]`)).toBeVisible();
  await noOverflow(page);
  // A new incoming message remains readable while composer is locked.
  fixture.addIncoming();
  await fixture.refresh();
  await expect(page.getByText('We can still talk while you are in jail.', { exact: true })).toBeVisible();
  fixture.setCase({ ...fixture.getCase(), sentenced_until: new Date(Date.now() + 1800).toISOString() });
  await fixture.refresh();
  await expect(page.getByTestId('circle-jail-muted')).not.toBeVisible({ timeout: 8000 });
  await expect(page.getByLabel('Message your Circle')).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Attach photo', exact: true })).toBeEnabled();
});
