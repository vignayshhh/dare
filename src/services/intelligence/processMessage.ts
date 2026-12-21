import { normalizeMessage, tokenizeMessage } from './normalize';
import { intelligenceRules, supportingRules } from './rules';
import type { ActivityEvidence, ActivityObligation, ActivitySlots, ConversationRelevance, IntelligenceAnalysis, IntelligenceCandidate, IntelligenceCategory, IntelligenceContext, IntelligenceMessage, IntelligenceRule, IntelligenceSuggestion, SpeechAct, SubjectHint } from './types';

const MAX_CONTEXT = 12;
const MAX_CONTEXT_AGE_MS = 30 * 60 * 1000;
const EXPIRY_MS = 24 * 60 * 60 * 1000;
const allRules = [...intelligenceRules, ...supportingRules];
const thresholds: Record<IntelligenceCategory, number> = {
  promise: 85, deal: 85, dare: 85, prediction: 85, rumour: 90, verdict: 85,
};

const negativeCommitment = /\b(?:i\s+(?:won't|will\s+not|can't|cannot|wouldn't|am\s+not\s+going\s+to)|not\s+promising|never\s+going\s+to|no\s+deal|deal\s+illa|treat\s+(?:thara|kuduk[kc]a)\s+(?:maaten|matten)|(?:panna|seiya)\s+(?:maaten|matten)|nu\s+(?:sollala|solala)|illa(?:\s+da)?)\b/i;
const explicitJoke = /\b(?:just\s+kidding|only\s+joking|don't\s+take\s+(?:me|it)\s+seriously|summa\s+sonnen|jk|lmao\s+jk|sarcasm)\b/i;
const jokeSignals = /(?:😂|🤣|🙃|😜|🙄)|\b(?:lol|haha|hehe)\b/iu;
const implausible = /\b(?:lamborghini|spaceship|million\s+dollars|moon|planet|unicorn)\b/i;
const reported = /\b(?:he|she|they|someone|avan|ava|avanga|yaaro|[a-z]{3,24})\s+(?:said|says|promised|told|sonnan|sonnaanga|sonna)\b|\b(?:nu\s+sonnan|nu\s+sonnaanga|promised\s+yesterday|said\s+yesterday)\b/i;
const hypothetical = /\b(?:if\s+i\s+(?:were|had)|if\s+we\s+(?:were|had)|imagine(?:\s+if)?|suppose\s+(?:i|we)|maybe\s+one\s+day|in\s+my\s+dreams|would\s+.*\s+if)\b/i;
const reportedQuote = /^(?:[^.!?]{0,35}\s+)?"(?:i(?:'ll| will)|naan)\b[^".!?]{2,90}"(?:\s*,?\s*[^.!?]{0,35}\s+(?:said|told|sonnan))?/i;
const conditional = /\b(?:if|when|once|whoever|vandha|kedacha|aana|mudicha|panna)\b/i;
const explicitCue = /\b(?:promise|swear|dare|challenge|bet|deal|predict|prediction|guess|pick|verdict|vote|decide|judge|jury|rumou?r|yaaru|mudiyuma|theerpu)\b/i;
const reciprocal = /\b(?:if\s+you|you\s+.{1,45}\s+(?:and|then|,)\s+i(?:'ll|\s+will)|nee\s+.{1,50}\s+naan|whoever\s+.{1,35}\s+(?:pays|buys|treats))\b/i;
const stakes = /\b(?:pay|buy|treat|bill|dinner|biryani|coffee|snacks|tharen|katturen)\b/i;
const futureOutcome = /\b(?:win|wins|winner|lose|loses|arrive|arrives|come\s+last|comes\s+last|finish|finishes|first|last|mudhala|placed|offer|jeippa|varuva|varuvaanga|vaanguva)\b/i;
const benignRumourTopic = /\b(?:canteen|cafe|library|museum|fest|festival|event|party|match|meetup|trip|college|quiz|menu|venue|date|schedule|team)\b/i;
const benignRumourPredicate = /\b(?:clos(?:e|es|ing)|shutting|open(?:s|ing)?|mov(?:e|es|ing)|postpon(?:e|ed)|cancel(?:s|led)?|chang(?:e|es|ing)|add(?:s|ing)?|maarudhu|aagudham|new\s+menu|late|early|online|date|venue|schedule|varudham|aagum|aam|irukku|unmaiya|nijama)\b/i;
const unverifiedCue = /\b(?:heard|rumou?r|apparently|word\s+is|someone\s+said|people\s+are\s+saying|is\s+it\s+true|kelvi(?:\s+patten)?|ketten|solraanga|unmaiya|nijama|confirm\s+aa)\b/i;
const sensitiveAllegation = /\b(?:cheat(?:ed|ing)?|crime|arrest(?:ed)?|pregnan(?:t|cy)|affair|dating|sex|abuse|assault|fired|sack(?:ed)?|illness|disease|suicid(?:e|al)|self.harm|secret|scandal|steal|stole|thief|drug|fraud)\b/i;
const personalRumour = /@[\p{L}\p{N}_]+|\b(?:he|she|his|her|him|avan|ava|teacher|professor|student|friend|boyfriend|girlfriend)\b/iu;
// Fail closed: only event/place, scheduling and menu language is eligible. An
// unknown name or allegation appended to an otherwise benign lead-in rejects it.
const safeRumourWords = new Set(`a aa ah aam aagudham aagum aagudhu adding apparently are anyone about around be been canteen cafe campus cancel cancelled change changing close closing confirm confirmed date december early event fest festival for friday from has have heard hours i indha intha irukku is it kelvi ketten ku la late library lunch maarudhu may menu midnight might month move moving museum new next nijama nu on online open opening oru party patten people postpone postponed really rumour rumor said saying schedule shutting someone solraanga staff sundays that the this timing to tomorrow trip true unconfirmed unmaiya venue varaikum varudham was week weekend will word quiz match meetup team college library monday tuesday wednesday thursday saturday sunday today tonight year soon do know any is there with`.split(/\s+/));
const tentativeCommitment = /\b(?:maybe|might|not\s+sure|paakalam|perhaps|probably)\b/i;
const socialCommitment = /\b(?:you|your|everyone|anyone|us|our|group|gang|circle|meetup|party|tomorrow|tonight|by\s+(?:\d|[a-z]+day))\b/i;
const shortAcceptance = /^(?:deal|(?:challenge|deal)\s+accepted|i\s+accept|accepted|i'm\s+in|okay|ok|seri(?:\s+da)?|kandippa)[!.,?]*$/i;
const clearDirectRequest = /\b(?:can|could|will|would)\s+you\s+(?!believe\b|guess\b|remember\b)[a-z][a-z'-]{2,24}\s+[^.!?]{2,70}/i;

export function detectNegation(text: string): boolean { return negativeCommitment.test(normalizeMessage(text)); }
/** Returns only explicit joking cues; sarcasm cannot be inferred reliably from text. */
export function detectSarcasm(text: string): boolean { return explicitJoke.test(normalizeMessage(text)); }
export function detectReportedSpeech(text: string): boolean { return reported.test(normalizeMessage(text)); }

const contextCues: Record<IntelligenceCategory, RegExp> = {
    promise: /\b(?:treat|promise|pay|biryani|bring|plates|tharen)\b/i,
    deal: /\b(?:deal|bet|loser|winner|treat|win|lose|buy)\b/i,
    dare: /\b(?:dare|challenge|prove|panni\s+kaatu|mudiyuma|can\s+do)\b/i,
    prediction: /\b(?:prediction|guess|win|first|last|yaaru)\b/i,
    rumour: /\b(?:rumou?r|heard|kelvi|unconfirmed)\b/i,
    verdict: /\b(?:verdict|vote|judge|decide|theerpu)\b/i,
};
function contextEvidence(category: IntelligenceCategory, recent: string[]): boolean {
  return recent.some(text => contextCues[category].test(text));
}

function matchingMembers(text: string, members: NonNullable<IntelligenceContext['members']>, allowPlain: boolean) {
  return members.filter(member => {
    const name = normalizeMessage(member.name);
    if (!name || (allowPlain && name.length < 3)) return false;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[ _]+');
    return new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}_])${allowPlain ? '@?' : '@'}${escaped}(?![\\p{L}\\p{M}\\p{N}_])`, 'iu').test(text);
  });
}

function subjectFor(rule: IntelligenceRule, message: IntelligenceMessage, context: IntelligenceContext, normalized: string,
  eligibleReplies: IntelligenceMessage[]): { id: string | null; name: string | null; source: SubjectHint } {
  if (rule.subjectHint === 'speaker') return { id: message.authorId, name: message.authorName, source: 'speaker' };
  const matches = matchingMembers(normalized, (context.members ?? []).filter(m => m.id !== message.authorId), rule.category === 'prediction');
  const distinct = [...new Map(matches.map(member => [member.id, member])).values()];
  if (distinct.length === 1) return { id: distinct[0].id, name: distinct[0].name, source: 'mention' };
  if (distinct.length > 1) return { id: null, name: null, source: 'unknown' };
  const replied = message.replyToId && eligibleReplies.find(row => row.id === message.replyToId);
  if (replied && replied.authorId !== message.authorId && rule.subjectHint !== 'unknown')
    return { id: replied.authorId, name: replied.authorName, source: 'reply' };
  return { id: null, name: null, source: 'unknown' };
}

function isUnsafeRumour(normalized: string, context: IntelligenceContext): boolean {
  if (!benignRumourTopic.test(normalized) || !benignRumourPredicate.test(normalized) || sensitiveAllegation.test(normalized) || personalRumour.test(normalized)) return true;
  if (matchingMembers(normalized, context.members ?? [], true).length > 0) return true;
  return tokenizeMessage(normalized).some(token => /[\p{L}\p{M}]/u.test(token) && !safeRumourWords.has(token));
}

function categoryPenalty(category: IntelligenceCategory, normalized: string, allMatches: IntelligenceRule[]): string[] {
  const reasons: string[] = [];
  const dealMatch = allMatches.some(rule => rule.category === 'deal' && rule.strength === 'strong');
  if (category === 'promise' && dealMatch && reciprocal.test(normalized) && stakes.test(normalized)) reasons.push('reciprocal deal takes precedence over promise');
  if (category === 'dare' && dealMatch && reciprocal.test(normalized) && stakes.test(normalized)) reasons.push('stake exchange takes precedence over dare');
  if (category === 'prediction' && !futureOutcome.test(normalized)) reasons.push('no specific future social outcome');
  return reasons;
}

function titleFor(category: IntelligenceCategory) {
  return ({ promise:'A promise from the chat', deal:'A deal from the chat', dare:'A dare from the chat',
    prediction:'A prediction from the chat', rumour:'A rumour to review', verdict:'A verdict for the Circle' } as const)[category];
}

const categoryActs: Record<IntelligenceCategory, SpeechAct> = {
  promise: 'commitment', deal: 'exchange', dare: 'challenge', prediction: 'forecast',
  rumour: 'unverified_report', verdict: 'collective_judgment',
};

function observedAct(text: string): SpeechAct {
  if (explicitJoke.test(text) || /\bsumma\s+joke\b/i.test(text)) return 'joke';
  if (reported.test(text) || reportedQuote.test(text)) return 'report';
  if (/\b(?:i\s+accept|accepted|challenge\s+accepted|deal\s+accepted)\b/i.test(text)) return 'acceptance';
  if (/\b(?:can\s+you|could\s+you|please|mudiyuma)\b/i.test(text)) return 'request';
  if (/\b(?:i(?:'ll| will)\s+[a-z][a-z'-]{2,24}|naan\s+[^.!?]{2,50}\s+(?:tharen|tharuven))\b/i.test(text)) return 'offer';
  if (/\b(?:okay|ok|seri)\b/i.test(text) && text.split(/\s+/).length < 7) return 'acknowledgement';
  return 'ordinary';
}

function extractSlots(text: string, rule: IntelligenceRule, message: IntelligenceMessage,
  subject: { id: string | null; name: string | null; source: SubjectHint },
  context: IntelligenceContext, reply?: { row: IntelligenceMessage; text: string } | null): ActivitySlots {
  const match = rule.pattern.exec(text);
  const matched = match?.[0] ?? '';
  const deadlinePhrase = text.match(/\b(?:tomorrow|tonight|today|next\s+(?:week|month)|by\s+(?:\d{1,2}(?::\d{2})?|[a-z]+day)|on\s+[a-z]+day|naalaikku|innikki)\b/i)?.[0] ?? null;
  const condition = text.match(/\b(?:if|when|once)\s+([^,.!?]{3,70})/i)?.[0] ??
    text.match(/\b[^,.!?]{2,40}\s+(?:vandha|kedacha|aana|mudicha|jeicha|panna)\b/i)?.[0] ?? null;
  const groupedAction = match?.groups?.action ?? null;
  const futureAction = matched.match(/\bi(?:'ll| will)\s+([a-z][a-z'-]{1,24}(?:\s+[a-z][a-z'-]*){0,4})/i)?.[1] ?? null;
  const explicitPromiseAction = matched.match(/\bi\s+(?:promise|swear)\s+(?:to|i(?:'ll| will))\s+([a-z][a-z'-]{1,24}(?:\s+[a-z][a-z'-]*){0,4})/i)?.[1] ?? null;
  const challengedAction = matched.match(/\b(?:dare\s+you\s+to|challenge\s+you\s+to|bet\s+you\s+(?:can't|cannot|won't))\s+([^,.!?]{2,65})/i)?.[1] ?? null;
  const tamilAction = matched.match(/\b(?:kondu\s+varen|vaangi\s+(?:tharen|tharuven)|mudichiduven|pay\s+panren|tharen|tharuven)\b/i)?.[0] ?? null;
  const tamilClauseAction = matched.match(/\bnaan\s+([a-z][a-z'-]*(?:\s+[a-z][a-z'-]*){0,4}\s+(?:panren|tharen|tharuven|katturen))\b/i)?.[1] ?? null;
  const replyChallengeAction = reply?.text.match(/\b(?:dare|challenge)\s+you\s+to\s+([^,.!?]{2,65})/i)?.[1] ?? null;
  const replyRequestAction = reply?.text.match(/\b(?:can|could|will|would)\s+you\s+([^,.!?]{3,65})/i)?.[1] ?? null;
  const replyDealAction = rule.category === 'deal' && reply?.text.match(/\b(?:if\s+you|you)\s+([^,.!?]{3,65})/i)?.[1] || null;
  const action = groupedAction ?? futureAction ?? explicitPromiseAction ?? challengedAction ?? tamilClauseAction ??
    tamilAction ?? replyChallengeAction ?? replyRequestAction ?? replyDealAction;
  const object = match?.groups?.object ?? (action?.split(/\s+/).slice(1).join(' ') || null);
  const topic = (rule.category === 'verdict' || rule.category === 'rumour') ? matched || null : null;
  const addressedMembers = matchingMembers(text, (context.members ?? []).filter(member => member.id !== message.authorId), false);
  const addressee = addressedMembers.length === 1 ? addressedMembers[0].name :
    reply && reply.row.authorId !== message.authorId ? reply.row.authorName : null;
  return {
    linguisticProposer: (rule.id.includes('.accept') || shortAcceptance.test(text)) && reply
      ? reply.row.authorName : message.authorName || null,
    commitmentSubject: ['promise','deal','dare'].includes(rule.category) ? subject.name : null,
    actor: subject.name,
    recipient: subject.source === 'speaker' ? addressee : subject.name,
    action, object, condition,
    outcome: rule.category === 'prediction' ? matched || null : null,
    topic,
    deadline: deadlinePhrase ? { phrase: deadlinePhrase, resolvedAt: null } : null,
  };
}

function evidenceFor(message: IntelligenceMessage, text: string, rules: IntelligenceRule[],
  reply?: { id: string; text: string } | null): ActivityEvidence[] {
  const evidence: ActivityEvidence[] = rules.map(rule => {
    const match = rule.pattern.exec(text);
    return { messageId: message.id, source: 'message', normalizedText: match?.[0] ?? text,
      role: 'speech_act', spans: match ? [[match.index, match.index + match[0].length]] : undefined,
      ruleId: rule.id, description: rule.evidence };
  });
  if (reply) evidence.push({ messageId: reply.id, source: 'reply', normalizedText: reply.text,
    role: 'context', ruleId: null, description: 'direct reply target provided related evidence' });
  return evidence;
}

function obligationsFor(category: IntelligenceCategory, act: SpeechAct, slots: ActivitySlots,
  subject: { id: string | null; name: string | null; source: SubjectHint }, text: string,
  message: IntelligenceMessage, context: IntelligenceContext, reply?: { row: IntelligenceMessage; text: string } | null): ActivityObligation[] {
  if (!['promise','deal','dare'].includes(category)) return [];
  if (category === 'dare' && act !== 'acceptance') return [];
  const speakerObligation: ActivityObligation = { participantId: subject.id, participantName: subject.name, participantSource: subject.source,
    action: slots.action, condition: slots.condition };
  if (category !== 'deal' || act === 'acceptance' || subject.source === 'unknown') return [speakerObligation];
  const counterpartyAction = text.match(/\bif\s+you\s+([^,.!?]{3,70})/i)?.[1] ??
    text.match(/\byou\s+([^,.!?]{3,70}?)(?:,|\s+and\s+i(?:'ll| will))/i)?.[1] ??
    text.match(/\b(?:nee|neenga)\s+([^,.!?]{3,70}?)(?:,|\s+naan\b)/i)?.[1] ?? null;
  if (!counterpartyAction) return [speakerObligation];
  const mentioned = matchingMembers(text, (context.members ?? []).filter(member => member.id !== message.authorId), false);
  const counterparty = mentioned.length === 1 ? mentioned[0] : null;
  const replied = reply && reply.row.authorId !== message.authorId ? reply.row : null;
  return [speakerObligation, {
    participantId: counterparty?.id ?? replied?.authorId ?? null,
    participantName: counterparty?.name ?? replied?.authorName ?? null,
    participantSource: counterparty ? 'mention' : replied ? 'reply' : 'unknown',
    action: counterpartyAction.trim(), condition: slots.condition,
  }];
}

/** Pure, bounded analysis. Diagnostics are also used by the developer-only debugger. */
export function analyzeMessage(message: IntelligenceMessage, context: IntelligenceContext = {}): IntelligenceAnalysis {
  const normalized = normalizeMessage(message.body ?? '');
  const tokens = tokenizeMessage(normalized);
  const analysis: IntelligenceAnalysis = { normalized, tokens, observedSpeechAct: observedAct(normalized), matchedRules: [],
    candidates: [], selectedCandidate: null, suppressionReasons: [], suggestion: null };
  if (!message.id || !message.circleId || !message.authorId || (tokens.length < 3 && !shortAcceptance.test(normalized)) ||
    tokens.length > 350 || normalized.length > 2000) {
    analysis.suppressionReasons.push('invalid or too short message'); return analysis;
  }
  const triggerTime = message.createdAt ? Date.parse(message.createdAt) : Date.now();
  const currentTime = Number.isFinite(triggerTime) ? triggerTime : Date.now();
  const recentWithText = (context.recentMessages ?? [])
    .filter(row => row.circleId === message.circleId && row.id !== message.id && Boolean(row.createdAt))
    .slice(-MAX_CONTEXT)
    .map(row => ({ row, text: normalizeMessage(row.body) })).filter(({ row, text }) => {
    if (row.circleId !== message.circleId || row.id === message.id || !row.createdAt) return false;
    if (reported.test(text) || reportedQuote.test(text) || explicitJoke.test(text) || negativeCommitment.test(text) || hypothetical.test(text)) return false;
    const time = Date.parse(row.createdAt);
    return Number.isFinite(time) && time <= currentTime && time >= currentTime - MAX_CONTEXT_AGE_MS;
  });
  const recentTexts = recentWithText.map(({ text }) => text);
  const eligibleReplies = recentWithText.map(({ row }) => row);
  const matches = allRules.filter(rule => rule.pattern.test(normalized));
  analysis.matchedRules = matches.map(({id,category,language,strength,subjectHint}) => ({id,category,language,strength,subjectHint}));
  if (!matches.length) { analysis.suppressionReasons.push('no conversational activity cue'); return analysis; }
  const explicitJoking = explicitJoke.test(normalized) || /\bsumma\s+joke\b/i.test(normalized);
  const reportedSpeech = reported.test(normalized) || reportedQuote.test(normalized);
  const counterfactual = hypothetical.test(normalized);
  const negated = negativeCommitment.test(normalized);
  const hasExchange = reciprocal.test(normalized) && stakes.test(normalized);
  const hasStrongDeal = matches.some(rule => rule.category === 'deal' && rule.strength === 'strong');
  const byCategory = new Map<IntelligenceCategory, IntelligenceRule[]>();
  for (const rule of matches) byCategory.set(rule.category, [...(byCategory.get(rule.category) ?? []), rule]);
  for (const [category, rules] of byCategory) {
    const primary = rules.find(rule => rule.strength === 'strong') ?? rules[0];
    const subject = subjectFor(primary, message, context, normalized, eligibleReplies);
    const relatedContext = contextEvidence(category, recentTexts);
    let confidence = primary.strength === 'strong' ? 82 : 48;
    const reasons = [primary.evidence];
    if (subject.source === 'unknown' && matchingMembers(normalized, context.members ?? [], category === 'prediction').length > 1)
      reasons.push('multiple possible members; subject selection required');
    const suppressedBy: string[] = [];
    let relatedReply: { id: string; text: string } | null = null;
    if (subject.id) { confidence += 5; reasons.push(`${subject.source} identified`); }
    if (relatedContext) { confidence += 5; reasons.push('related recent conversation'); }
    if (explicitCue.test(normalized)) { confidence += 5; reasons.push('explicit activity cue'); }
    if (conditional.test(normalized) && (category === 'promise' || category === 'deal')) { confidence += 5; reasons.push('conditional commitment'); }
    if (category === 'deal' && primary.strength === 'strong') { confidence += 7; reasons.push('explicit exchange or stake'); }
    if (category === 'dare' && primary.strength === 'strong') { confidence += 5; reasons.push('direct challenge construction'); }
    if (category === 'deal' && hasExchange) { confidence += 10; reasons.push('reciprocal exchange or stake'); }
    if (category === 'prediction' && futureOutcome.test(normalized)) { confidence += 5; reasons.push('specific future outcome'); }
    if (category === 'rumour' && benignRumourTopic.test(normalized) && unverifiedCue.test(normalized)) { confidence += 10; reasons.push('unverified public/event update'); }
    if (rules.length > 1) confidence += 3;
    if (primary.strength === 'supporting') {
      const replyTarget = message.replyToId && recentWithText.find(({ row }) => row.id === message.replyToId);
      const acceptance = shortAcceptance.test(normalized) ||
        (rules.some(rule => rule.id.includes('.accept_generic')) && !/\bi(?:'ll| will)\b/i.test(normalized));
      const targetStrong = Boolean(replyTarget && intelligenceRules.some(rule => rule.category === category && rule.pattern.test(replyTarget.text)));
      const targetRequest = Boolean(replyTarget && category === 'promise' && clearDirectRequest.test(replyTarget.text));
      const targetMentions = replyTarget ? matchingMembers(replyTarget.text, context.members ?? [], false) : [];
      const addressedElsewhere = targetMentions.length > 0 && !targetMentions.some(member => member.id === message.authorId);
      const replyEvidence = Boolean(replyTarget && !addressedElsewhere &&
        (acceptance ? (category === 'promise' ? targetRequest : targetStrong) : contextEvidence(category, [replyTarget.text])));
      if (replyEvidence && replyTarget) {
        relatedReply = { id: replyTarget.row.id, text: replyTarget.text };
        confidence += 35; reasons.push('reply to related activity context');
      }
      else suppressedBy.push('supporting cue needs a related reply');
    }
    if (explicitJoking) suppressedBy.push('explicitly marked as a joke');
    else if (jokeSignals.test(normalized)) {
      // A laughing emoji is common in playful challenges, not proof of sarcasm.
      confidence -= category === 'dare' && primary.strength === 'strong' ? 0 : 4;
      reasons.push('joking tone is uncertain');
    }
    if (implausible.test(normalized) && jokeSignals.test(normalized)) suppressedBy.push('implausible joking statement');
    if (counterfactual) suppressedBy.push('counterfactual or imagined statement');
    if (category === 'promise' && rules.some(rule => rule.id === 'promise.en.first_person_action') &&
      !socialCommitment.test(normalized) && !/\b(?:promise|swear|my\s+treat)\b/i.test(normalized))
      suppressedBy.push('routine first-person action without social commitment or stated future occasion');
    if (category === 'promise' && /\b(?:for\s+myself|for\s+my\s+own\s+use)\b/i.test(normalized))
      suppressedBy.push('self-directed routine action');
    if (category === 'promise' && rules.some(rule => rule.id === 'promise.ta.object_speaker_bring') &&
      (!/\b(?:da|dha|unakku|ungalukku|ellarukkum|treat|party|vandha|kedacha|aana|tomorrow|naalaikku)\b/i.test(normalized) ||
        /\b(?:ah|aa)\s*\?/i.test(normalized)))
      suppressedBy.push('object-before-speaker bring lacks clear social commitment');
    if ((category === 'promise' || category === 'deal') && tentativeCommitment.test(normalized)) suppressedBy.push('tentative rather than committed');
    if (reportedSpeech && category !== 'rumour' &&
      !(category === 'dare' && /\byou\s+said\b[\s\S]{0,55}(?:show\s+us|prove\s+it)/i.test(normalized)))
      suppressedBy.push('reported speech, not speaker intent');
    if (negated && !((category === 'dare' && /\b(?:bet\s+you\s+can't|you\s+won't|don't\s+have\s+the\s+guts)\b/.test(normalized)) || category === 'prediction'))
      suppressedBy.push('negated commitment or agreement');
    if (category === 'rumour' && isUnsafeRumour(normalized, context)) suppressedBy.push('person-targeted or sensitive rumour');
    suppressedBy.push(...categoryPenalty(category, normalized, matches));
    if (category === 'promise' && hasStrongDeal && stakes.test(normalized)) confidence -= 20;
    if (category === 'dare' && hasStrongDeal && stakes.test(normalized)) confidence -= 20;
    if (category === 'prediction' && primary.strength === 'supporting') confidence -= 10;
    if (category === 'dare' && /\bplease\b/i.test(normalized)) suppressedBy.push('polite request rather than challenge');
    if (category === 'prediction' && /\bactually\b[^.!?]{0,55}\b(?:just\s+need|live\s+score|not\s+a\s+prediction)\b/i.test(normalized))
      suppressedBy.push('speaker corrected prediction cue to ordinary information request');
    if (['promise','deal'].includes(category) && primary.subjectHint === 'speaker' && !subject.id)
      suppressedBy.push('commitment subject unresolved');
    const speechAct: SpeechAct = rules.some(rule => rule.id.includes('.accept')) ||
      (primary.strength === 'supporting' && shortAcceptance.test(normalized)) ? 'acceptance' : categoryActs[category];
    const relevance: ConversationRelevance = category === 'promise' &&
      rules.some(rule => rule.id === 'promise.en.first_person_action') && !socialCommitment.test(normalized)
      ? 'routine' : primary.strength === 'supporting' && !relatedReply ? 'uncertain' : 'social';
    const replyTargetForSlots = message.replyToId && recentWithText.find(({ row }) => row.id === message.replyToId);
    const slots = extractSlots(normalized, primary, message, subject, context, replyTargetForSlots || null);
    const evidence = evidenceFor(message, normalized, rules, relatedReply);
    const obligations = obligationsFor(category, speechAct, slots, subject, normalized, message, context, replyTargetForSlots || null);
    const candidate: IntelligenceCandidate = {
      category, speechAct, relevance, slots, evidence, obligations,
      confidence: Math.max(0, Math.min(100, confidence)), ruleIds: rules.map(rule => rule.id), reasons,
      subjectId: subject.id, subjectName: subject.name, subjectSource: subject.source, suppressedBy,
    };
    analysis.candidates.push(candidate);
  }
  analysis.candidates.sort((a,b) => b.confidence - a.confidence || a.category.localeCompare(b.category));
  const selected = analysis.candidates.find(candidate => candidate.suppressedBy.length === 0 && candidate.confidence >= thresholds[candidate.category]);
  if (!selected) {
    analysis.suppressionReasons.push(...new Set(analysis.candidates.flatMap(candidate => candidate.suppressedBy)));
    if (!analysis.suppressionReasons.length) analysis.suppressionReasons.push('confidence below category threshold');
    return analysis;
  }
  const key = `${message.circleId}:${message.id}:${selected.category}`;
  analysis.selectedCandidate = selected;
  analysis.observedSpeechAct = selected.speechAct;
  if (context.existingActivityMessageIds?.includes(message.id) || context.existingSuggestionKeys?.includes(key)) {
    analysis.suppressionReasons.push('duplicate suggestion or existing activity'); return analysis;
  }
  const created = message.createdAt ? Date.parse(message.createdAt) : Date.now();
  const expiresAt = new Date((Number.isFinite(created) ? created : Date.now()) + EXPIRY_MS).toISOString();
  if (Date.parse(expiresAt) <= Date.now()) { analysis.suppressionReasons.push('message expired'); return analysis; }
  analysis.suggestion = {
    key, ruleId: selected.ruleIds[0], messageId: message.id, circleId: message.circleId,
    category: selected.category, title: titleFor(selected.category), description: message.body.trim().slice(0, 500),
    confidence: selected.confidence, reasons: selected.reasons, subjectId: selected.subjectId,
    subjectName: selected.subjectName, requiresSubjectSelection: !selected.subjectId, expiresAt,
    intent: { speechAct: selected.speechAct, relevance: selected.relevance, slots: selected.slots,
      evidence: selected.evidence, obligations: selected.obligations },
  };
  return analysis;
}

export function processMessage(message: IntelligenceMessage, context: IntelligenceContext = {}): IntelligenceSuggestion | null {
  return analyzeMessage(message, context).suggestion;
}
