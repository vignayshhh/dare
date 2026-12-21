import { analyzeMessage } from '../processMessage';
import type { IntelligenceMessage } from '../types';

const now = Date.now();
const earlier = new Date(now - 60_000).toISOString();
const later = new Date(now).toISOString();
const base = { circleId: 'circle-1', authorId: 'speaker', authorName: 'Speaker', createdAt: later };
const message = (id: string, body: string, extra: Partial<IntelligenceMessage> = {}): IntelligenceMessage =>
  ({ ...base, id, body, ...extra });

test('structured Promise keeps proposer, subject, object and unresolved deadline distinct', () => {
  const result = analyzeMessage(message('offer', 'Sweet box naan kondu varen da.'));
  expect(result.suggestion?.category).toBe('promise');
  expect(result.selectedCandidate?.slots).toEqual(expect.objectContaining({
    linguisticProposer: 'Speaker', commitmentSubject: 'Speaker',
    object: 'sweet box', action: 'kondu varen',
  }));
  expect(result.selectedCandidate?.obligations).toEqual([expect.objectContaining({
    participantId: 'speaker', participantSource: 'speaker', action: 'kondu varen',
  })]);
  expect(result.selectedCandidate?.evidence[0]).toEqual(expect.objectContaining({
    messageId: 'offer', source: 'message', role: 'speech_act', ruleId: 'promise.ta.object_speaker_bring',
  }));
  expect(analyzeMessage(message('timed', "I'll bring food for everyone tomorrow.")).selectedCandidate?.slots.deadline)
    .toEqual({ phrase: 'tomorrow', resolvedAt: null });
});

test.each([
  'Sweet box naan kondu vandhen da.', // past completed action
  'Sweet box naan kondu varen nu sollala da.', // denied offer
  'Rahul said sweet box naan kondu varen da.', // report of another speaker
  'Office-ku laptop naan kondu varen.', // routine commute, no social commitment
  'Ticket naan kondu varen ah?', // question rather than undertaking
  'Sweet box naan kondu varala da.', // explicit Tamil non-delivery
])('object-before-speaker template rejects non-commitment: %s', body => {
  expect(analyzeMessage(message(body, body)).suggestion).toBeNull();
});

test('challenge acceptance commits the replying speaker only for a direct, valid challenge', () => {
  const challenge = message('challenge', 'I dare you to sing a verse.', {
    authorId: 'challenger', authorName: 'Challenger', createdAt: earlier,
  });
  const accepted = analyzeMessage(message('accepted', 'Challenge accepted', { replyToId: challenge.id }),
    { recentMessages: [challenge] });
  expect(accepted.suggestion?.category).toBe('dare');
  expect(accepted.selectedCandidate).toEqual(expect.objectContaining({
    speechAct: 'acceptance', subjectId: 'speaker', subjectSource: 'speaker',
  }));
  expect(accepted.selectedCandidate?.slots.recipient).toBe('Challenger');
  expect(accepted.selectedCandidate?.slots.linguisticProposer).toBe('Challenger');
  expect(accepted.selectedCandidate?.obligations[0].participantId).toBe('speaker');
  expect(accepted.selectedCandidate?.evidence).toEqual(expect.arrayContaining([
    expect.objectContaining({ source: 'reply', messageId: 'challenge' }),
  ]));
  const shortYes = analyzeMessage(message('short-yes', 'Seri da', { replyToId: challenge.id }),
    { recentMessages: [challenge] });
  expect(shortYes.suggestion?.category).toBe('dare');
  expect(shortYes.selectedCandidate?.slots.linguisticProposer).toBe('Challenger');
});

test('short direct-reply acceptance inherits a clear request or challenge only', () => {
  const request = message('request-target', 'Can you bring plates for everyone?', {
    authorId: 'requester', authorName: 'Requester', createdAt: earlier,
  });
  const answer = analyzeMessage(message('okay', 'Okay', { replyToId: request.id }), { recentMessages: [request] });
  expect(answer.suggestion?.category).toBe('promise');
  expect(answer.selectedCandidate).toEqual(expect.objectContaining({ speechAct: 'acceptance', subjectId: 'speaker' }));
  expect(answer.selectedCandidate?.slots).toEqual(expect.objectContaining({
    linguisticProposer: 'Requester', commitmentSubject: 'Speaker', recipient: 'Requester', action: 'bring plates for everyone',
  }));
  expect(analyzeMessage(message('standalone', 'Okay')).suggestion).toBeNull();
  const vague = message('vague-target', 'Can you believe this?', {
    authorId: 'requester', authorName: 'Requester', createdAt: earlier,
  });
  expect(analyzeMessage(message('vague-okay', 'Okay', { replyToId: vague.id }),
    { recentMessages: [vague] }).suggestion).toBeNull();
  const otherOffer = message('offer-target', "I'll bring plates for everyone.", {
    authorId: 'requester', authorName: 'Requester', createdAt: earlier,
  });
  expect(analyzeMessage(message('ack-only', 'Okay', { replyToId: otherOffer.id }),
    { recentMessages: [otherOffer] }).suggestion).toBeNull();
});

test('bilateral Deal records distinct obligations without inventing the unnamed listener', () => {
  const result = analyzeMessage(message('exchange', "If you wash the dishes, I'll dry them."));
  expect(result.suggestion?.category).toBe('deal');
  expect(result.selectedCandidate?.obligations).toHaveLength(2);
  expect(result.selectedCandidate?.obligations[0]).toEqual(expect.objectContaining({
    participantId: 'speaker', participantSource: 'speaker',
  }));
  expect(result.selectedCandidate?.obligations[1]).toEqual(expect.objectContaining({
    participantId: null, participantSource: 'unknown', action: 'wash the dishes',
  }));
  const addressed = analyzeMessage(message('addressed-exchange', "@Maya, if you wash the dishes, I'll dry them."),
    { members: [{ id: 'maya', name: 'Maya' }] });
  expect(addressed.selectedCandidate?.obligations[1]).toEqual(expect.objectContaining({
    participantId: 'maya', participantSource: 'mention',
  }));
});

test('a one-word Deal is acceptance only as a direct reply to explicit bilateral terms', () => {
  const terms = message('terms', "If you wash the dishes, I'll dry them.", {
    authorId: 'proposer', authorName: 'Proposer', createdAt: earlier,
  });
  const accepted = analyzeMessage(message('deal-accepted', 'Deal', { replyToId: terms.id }),
    { recentMessages: [terms] });
  expect(accepted.suggestion?.category).toBe('deal');
  expect(accepted.selectedCandidate).toEqual(expect.objectContaining({
    speechAct: 'acceptance', subjectId: 'speaker',
  }));
  expect(accepted.selectedCandidate?.slots.linguisticProposer).toBe('Proposer');
  expect(analyzeMessage(message('deal-alone', 'Deal')).suggestion).toBeNull();
});

test('acceptance cannot borrow an unrelated or differently addressed reply', () => {
  const unrelated = message('unrelated', 'I can sing a verse.', {
    authorId: 'challenger', authorName: 'Challenger', createdAt: earlier,
  });
  expect(analyzeMessage(message('no-terms', 'Challenge accepted', { replyToId: unrelated.id }),
    { recentMessages: [unrelated] }).suggestion).toBeNull();
  const otherTarget = message('other-target', '@Maya, I dare you to sing.', {
    authorId: 'challenger', authorName: 'Challenger', createdAt: earlier,
  });
  expect(analyzeMessage(message('wrong-person', 'Challenge accepted', { replyToId: otherTarget.id }),
    { recentMessages: [otherTarget], members: [{ id: 'maya', name: 'Maya' }] }).suggestion).toBeNull();
});

test('suppressed ordinary and reported messages retain observed speech acts', () => {
  expect(analyzeMessage(message('request', 'Can you send the file?')).observedSpeechAct).toBe('request');
  expect(analyzeMessage(message('report', 'Rahul said he would pay.')).observedSpeechAct).toBe('report');
  expect(analyzeMessage(message('joke', 'Just kidding, I dare you to fly.')).observedSpeechAct).toBe('joke');
});
