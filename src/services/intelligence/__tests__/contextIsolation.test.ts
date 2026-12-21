import { processMessage } from '../index';
import type { IntelligenceMessage } from '../types';

const now = Date.now();
const row = (id: string, body: string, overrides: Partial<IntelligenceMessage> = {}): IntelligenceMessage => ({
  id, body, circleId: 'circle-a', authorId: id === 'current' ? 'speaker' : 'friend',
  authorName: id === 'current' ? 'Arun' : 'Maya', createdAt: new Date(now - 1_000).toISOString(),
  ...overrides,
});

const followup = (replyToId?: string) => row('current', "Okay, I'll do it.", { replyToId });
const activityPrompt = row('activity', 'Can someone bring plates for the picnic?');

test('a supporting cue needs the exact related reply target', () => {
  expect(processMessage(followup())).toBeNull();
  expect(processMessage(followup('activity'), { recentMessages: [activityPrompt] })?.category).toBe('promise');
});

test('another relevant message nearby does not lend context to an unrelated reply', () => {
  const unrelated = row('unrelated', 'Movie starts at seven tonight.');
  expect(processMessage(followup('unrelated'), { recentMessages: [activityPrompt, unrelated] })).toBeNull();
});

test('another Circle cannot supply reply evidence', () => {
  const elsewhere = row('activity', activityPrompt.body, { circleId: 'circle-b' });
  expect(processMessage(followup('activity'), { recentMessages: [elsewhere] })).toBeNull();
});

test('reply context outside the last 12 messages cannot revive a supporting cue', () => {
  const filler = Array.from({ length: 12 }, (_, index) => row(`filler-${index}`, `The bus is at stop ${index}.`));
  expect(processMessage(followup('activity'), { recentMessages: [activityPrompt, ...filler] })).toBeNull();
});

test('a future-dated reply target cannot lend evidence to an earlier message', () => {
  const future = row('activity', activityPrompt.body, { createdAt: new Date(now + 60_000).toISOString() });
  expect(processMessage(followup('activity'), { recentMessages: [future] })).toBeNull();
});

test('a stale reply target cannot create a new activity from a vague follow-up', () => {
  const stale = row('activity', activityPrompt.body, { createdAt: new Date(now - 3 * 86_400_000).toISOString() });
  expect(processMessage(followup('activity'), { recentMessages: [stale] })).toBeNull();
});

test('a reported quote is not fresh activity context for a vague reply', () => {
  const quote = row('activity', '“I promise I will bring plates,” Rahul said yesterday.');
  expect(processMessage(followup('activity'), { recentMessages: [quote] })).toBeNull();
});
