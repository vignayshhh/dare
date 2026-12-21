import { normalizeMessage, processMessage, tokenizeMessage } from '../index';

const base = {
  circleId: 'circle', authorId: 'speaker', authorName: 'Arun', createdAt: new Date().toISOString(),
};

test('Tamil vowel combining marks survive normalization and tokenization', () => {
  const normalized = normalizeMessage('நான் வரேன் 😊');
  expect(normalized).toContain('நான்');
  expect(tokenizeMessage(normalized)).toContain('நான்');
});

test.each([
  ['@Sari, I dare you to dance', '@sari'],
  ['@Nan, I dare you to dance', '@nan'],
  ['@Ila, I dare you to dance', '@ila'],
  ['@Aarrron, I dare you to dance', '@aarrron'],
  ['😂 @Sari, I dare you to dance da!', '@sari'],
])('member mention spelling is preserved: %s', (input, expected) => {
  expect(normalizeMessage(input)).toContain(expected);
});

test('ordinary English words and names do not become Tanglish aliases', () => {
  expect(normalizeMessage('a silk sari')).toContain('silk sari');
  expect(normalizeMessage('Nan will bring snacks.')).toContain('nan will bring snacks');
});

test('a partial @mention never resolves another member by substring', () => {
  const result = processMessage({ ...base, id: 'mention', body: '@May, I dare you to clap.' }, {
    members: [{ id: 'speaker', name: 'Arun' }, { id: 'maya', name: 'Maya' }],
  });
  expect(result?.category).toBe('dare');
  expect(result?.subjectId).toBeNull();
  expect(result?.requiresSubjectSelection).toBe(true);
});

test('explicit short @mention resolves only the exact Circle member', () => {
  const result = processMessage({ ...base, id: 'short-mention', body: '@Mo, I dare you to clap.' }, {
    members: [{ id: 'speaker', name: 'Arun' }, { id: 'mo', name: 'Mo' }, { id: 'mohan', name: 'Mohan' }],
  });
  expect(result?.category).toBe('dare');
  expect(result?.subjectId).toBe('mo');
});

test('duplicate display names require subject selection', () => {
  const result = processMessage({ ...base, id: 'duplicate-names', body: '@Maya, I dare you to sing.' }, {
    members: [{ id: 'speaker', name: 'Arun' }, { id: 'maya-1', name: 'Maya' }, { id: 'maya-2', name: 'Maya' }],
  });
  expect(result?.category).toBe('dare');
  expect(result?.subjectId).toBeNull();
});

test('multiple mentioned members require subject selection', () => {
  const result = processMessage({ ...base, id: 'multi-mentions', body: '@Maya and @Vignesh, I dare you to sing.' }, {
    members: [{ id: 'speaker', name: 'Arun' }, { id: 'maya', name: 'Maya' }, { id: 'vignesh', name: 'Vignesh' }],
  });
  expect(result?.category).toBe('dare');
  expect(result?.subjectId).toBeNull();
});

test('reply in another Circle cannot resolve this Circle subject', () => {
  const result = processMessage({ ...base, id: 'cross-circle-reply', body: 'I dare you to sing.', replyToId: 'other-message' }, {
    recentMessages: [{ id: 'other-message', circleId: 'other-circle', authorId: 'maya', authorName: 'Maya', body: 'I can sing.' }],
    members: [{ id: 'speaker', name: 'Arun' }, { id: 'maya', name: 'Maya' }],
  });
  expect(result?.category).toBe('dare');
  expect(result?.subjectId).toBeNull();
});

test.each([
  'I dare you to dance! 😂', 'I dare you to dance???', 'I dare you to dance da',
])('explicit challenge survives punctuation and trailing particles: %s', body => {
  expect(processMessage({ ...base, id: `challenge-${body}`, body })?.category).toBe('dare');
});

test.each([
  ['I’ll bring chai for everyone tomorrow. 😊', 'promise'],
  ["If you win, I'll pay — deal?", 'deal'],
  ['Yaaru first varuva?? 👀', 'prediction'],
  ['Heard a rumour the canteen is closing on Friday! ☕', 'rumour'],
  ['Circle vote pannunga: blue or red?', 'verdict'],
  ['Naan treat tharen da!!! 🎉', 'promise'],
  ["I'll bring snacks🍟 for everyone tomorrow!", 'promise'],
] as const)('mixed punctuation and emoji boundaries: %s', (body, category) => {
  expect(processMessage({ ...base, id: `punctuation-${body}`, body })?.category).toBe(category);
});

test.each([
  'The daredevil bought a dealbreaker shirt.',
  'Her scarf has the word promise printed on it.',
  'He said “I dare you to sing” in the movie.',
])('activity words inside unrelated or reported text are not activities: %s', body => {
  expect(processMessage({ ...base, id: `word-boundary-${body}`, body })).toBeNull();
});

test.each([
  "If I were rich, I'd buy everyone a car.",
  'Imagine naan millionaire aana ellarukkum car vaangi tharen.',
])('hypothetical is not a commitment: %s', body => {
  expect(processMessage({ ...base, id: `hypothetical-${body}`, body })).toBeNull();
});

test.each([
  'Word is the cafe is opening late because Kavin was sleeping with the owner.',
  'Apparently the canteen is changing its menu because Kavin is HIV positive.',
  'Fest date change aagum nu solraanga, Prakash ku AIDS irukku.',
  'Heard a rumour the event is cancelled because Kavin takes bribes.',
  'Heard the cafe is closing. ரவி மோசடி செய்தான்',
])('rumour with a benign topic and a sensitive person claim is suppressed: %s', body => {
  expect(processMessage({ ...base, id: `unsafe-rumour-${body}`, body })).toBeNull();
});
