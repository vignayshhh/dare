import { analyzeMessage } from '../processMessage';
import type { IntelligenceMessage } from '../types';

const baseTime = Date.now();
const members = [
  { id: 'arun', name: 'Arun' }, { id: 'maya', name: 'Maya' }, { id: 'ravi', name: 'Ravi' },
];
const row = (id: string, authorId: string, authorName: string, body: string,
  offsetSeconds: number, replyToId?: string): IntelligenceMessage => ({
  id, circleId: 'circle-sequence', authorId, authorName, body, replyToId,
  createdAt: new Date(baseTime + offsetSeconds * 1000).toISOString(),
});

test.each(['Okay', 'Seri da', 'Kandippa'])('%s accepts a directly replied-to request for the replying speaker', answer => {
  const request = row('request', 'arun', 'Arun', '@Maya, can you bring cups for everyone tomorrow?', -20);
  const reply = row(`reply-${answer}`, 'maya', 'Maya', answer, 0, request.id);
  const result = analyzeMessage(reply, { recentMessages: [request], members });
  expect(result.suggestion?.category).toBe('promise');
  expect(result.selectedCandidate).toEqual(expect.objectContaining({
    speechAct: 'acceptance', subjectId: 'maya', subjectName: 'Maya',
  }));
  expect(result.selectedCandidate?.slots).toEqual(expect.objectContaining({
    linguisticProposer: 'Arun', commitmentSubject: 'Maya', recipient: 'Arun',
  }));
  expect(result.selectedCandidate?.evidence.map(item => item.messageId)).toEqual(expect.arrayContaining(['request', reply.id]));
});

test('a third person cannot accept a request addressed to someone else', () => {
  const request = row('request-other', 'arun', 'Arun', '@Maya, can you bring cups for everyone?', -20);
  const reply = row('reply-ravi', 'ravi', 'Ravi', 'Okay', 0, request.id);
  expect(analyzeMessage(reply, { recentMessages: [request], members }).suggestion).toBeNull();
});

test('challenge acceptance and bilateral Deal acceptance retain their proposers and subjects', () => {
  const challenge = row('challenge', 'arun', 'Arun', '@Maya, I dare you to sing one line.', -30);
  const acceptedChallenge = row('challenge-reply', 'maya', 'Maya', 'Challenge accepted', -20, challenge.id);
  const dare = analyzeMessage(acceptedChallenge, { recentMessages: [challenge], members });
  expect(dare.selectedCandidate?.slots).toEqual(expect.objectContaining({
    linguisticProposer: 'Arun', commitmentSubject: 'Maya',
  }));

  const terms = row('terms', 'arun', 'Arun', "If you wash the dishes, I'll dry them.", -10);
  const dealReply = row('deal-reply', 'maya', 'Maya', 'Deal', 0, terms.id);
  const deal = analyzeMessage(dealReply, { recentMessages: [challenge, acceptedChallenge, terms], members });
  expect(deal.suggestion?.category).toBe('deal');
  expect(deal.selectedCandidate).toEqual(expect.objectContaining({ speechAct: 'acceptance', subjectId: 'maya' }));
  expect(deal.selectedCandidate?.slots.linguisticProposer).toBe('Arun');
});

test('conditions are extracted while reports, jokes and quoted repetitions do not become commitments', () => {
  const conditional = row('conditional', 'maya', 'Maya', "If the results arrive, I'll bring sweets for everyone tomorrow.", 0);
  expect(analyzeMessage(conditional, { members }).selectedCandidate?.slots).toEqual(expect.objectContaining({
    condition: expect.stringMatching(/^if the results arrive/i),
    deadline: { phrase: 'tomorrow', resolvedAt: null },
  }));
  expect(analyzeMessage(row('reported', 'arun', 'Arun', 'Maya said she would bring sweets tomorrow.', 1), { members }).suggestion).toBeNull();

  const request = row('joke-request', 'arun', 'Arun', '@Maya, can you bring sweets?', -10);
  const joke = row('joke-reply', 'maya', 'Maya', 'Okay, just kidding 😂', 0, request.id);
  expect(analyzeMessage(joke, { recentMessages: [request], members }).suggestion).toBeNull();
  expect(analyzeMessage(row('quoted', 'arun', 'Arun', 'She said "I\'ll bring sweets for everyone tomorrow."', 2), { members }).suggestion).toBeNull();
});

test('message identity controls duplication; repeated wording is independently evidenced', () => {
  const first = row('repeat-1', 'maya', 'Maya', "I'll bring snacks for everyone tomorrow.", 0);
  const second = row('repeat-2', 'maya', 'Maya', first.body, 1);
  const firstResult = analyzeMessage(first, { members });
  const secondResult = analyzeMessage(second, { members });
  expect(firstResult.suggestion?.key).not.toBe(secondResult.suggestion?.key);
  expect(secondResult.selectedCandidate?.evidence[0].messageId).toBe('repeat-2');
  expect(analyzeMessage(second, { members, existingSuggestionKeys: [secondResult.suggestion!.key] }).suggestion).toBeNull();
});

test('ambiguous challenged participants remain unresolved and are never silently assigned', () => {
  const challenge = row('ambiguous', 'arun', 'Arun', '@Maya @Ravi, I dare you to sing.', 0);
  const result = analyzeMessage(challenge, { members });
  expect(result.suggestion?.category).toBe('dare');
  expect(result.suggestion?.subjectId).toBeNull();
  expect(result.suggestion?.requiresSubjectSelection).toBe(true);
});
