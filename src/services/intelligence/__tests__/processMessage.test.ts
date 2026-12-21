import { processMessage, normalizeMessage, intelligenceRules, ruleCounts } from '../index';
import type { IntelligenceCategory, IntelligenceMessage } from '../index';

let index = 0;
const message = (body: string, overrides: Partial<IntelligenceMessage> = {}): IntelligenceMessage => ({
  id: `m-${++index}`, circleId: 'circle-1', authorId: 'u-1', authorName: 'Rahul', body,
  createdAt: new Date().toISOString(), ...overrides,
});

describe('Darren rule engine', () => {
  it.each<[string, IntelligenceCategory]>([
    ["I'll buy everyone biryani if I get placed.", 'promise'],
    ['I promise I will buy you food.', 'promise'],
    ['Naan kandippa vaangi tharen da.', 'promise'],
    ['Dei placement vandha biryani treat da.', 'promise'],
    ["If you win, I'll pay for dinner.", 'deal'],
    ['Nee win panna naan treat.', 'deal'],
    ['I dare you to finish this.', 'dare'],
    ['Unnala panna mudiyuma?', 'dare'],
    ["Bet you can't finish this challenge.", 'dare'],
    ["You won't do it, I dare you to try.", 'dare'],
    ['Who will arrive last?', 'prediction'],
    ['Yaaru first varuva?', 'prediction'],
    ["What's the Circle's verdict on this fight?", 'verdict'],
    ['I am going to bring everyone snacks.', 'promise'],
    ['Unakku naan biryani tharen da.', 'promise'],
    ['When you finish this I will cover the bill.', 'deal'],
    ['Yaru last varuva?', 'prediction'],
  ])('detects %s as %s', (body, expected) => {
    expect(processMessage(message(body))?.category).toBe(expected);
  });

  it.each([
    "I won't buy biryani.", "I'm not promising anything.", 'Naan treat thara maten.',
    'Naan panna maaten.', 'Idhu deal illa.', 'Yeah sure, I will buy a Lamborghini 😂😂',
    'Naan treat tharen da. Summa sonnen.', 'He said he will buy biryani.',
    'Rahul promised yesterday.', 'Okay, I will do it.', 'Deal?', 'The movie was good.',
    'I heard a rumour that Rahul is leaving.',
  ])('deliberately ignores %s', body => {
    expect(processMessage(message(body))).toBeNull();
  });

  it('handles Tanglish spelling and repeated letters without stripping emoji', () => {
    expect(normalizeMessage('NAN PANNUREN DAAA 😂')).toBe('naan panren da 😂');
  });

  it('requires context for vague supporting statements', () => {
    const previous = message('I dare you to finish this challenge');
    const followup = message("Okay, I'll do it.");
    // A follow-up is only eligible when the related context makes intent clear.
    const result = processMessage(followup, { recentMessages: [previous] });
    expect(result === null || result.confidence >= 85).toBe(true);
  });

  it('resolves a direct mention and prevents duplicates', () => {
    const row = message('I dare you to finish this @Vignesh');
    const context = { members: [{ id: 'u-1', name: 'Rahul' }, { id: 'u-2', name: 'Vignesh' }] };
    const result = processMessage(row, context);
    expect(result?.subjectId).toBe('u-2');
    expect(processMessage(row, { ...context, existingSuggestionKeys: [result!.key] })).toBeNull();
    expect(processMessage(row, { ...context, existingActivityMessageIds: [row.id] })).toBeNull();
  });

  it('requires selection for a dare with no identifiable challenged member', () => {
    const result = processMessage(message('I dare you to finish this challenge'));
    expect(result?.category).toBe('dare');
    expect(result?.subjectId).toBeNull();
    expect(result?.requiresSubjectSelection).toBe(true);
  });

  it('rejects expired messages and unrelated Circle context', () => {
    const row = message('I dare you to finish this', { createdAt: '2020-01-01T00:00:00.000Z' });
    expect(processMessage(row)).toBeNull();
    expect(processMessage(message('Okay, I will pay'), { recentMessages: [message('Who wins?', { circleId: 'other' })] })).toBeNull();
  });

  it('uses stable unique rule IDs and inventories each language', () => {
    const ids = intelligenceRules.map(rule => rule.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(id => !/\.(?:english|tanglish)\.\d+$/.test(id))).toBe(true);
    for (const value of Object.values(ruleCounts)) {
      expect(value.english).toBeGreaterThan(0);
      expect(value.tanglish).toBeGreaterThan(0);
    }
  });
});
