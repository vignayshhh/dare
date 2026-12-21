export { processMessage, analyzeMessage, detectNegation, detectSarcasm, detectReportedSpeech } from './processMessage';
export { normalizeMessage, tokenizeMessage } from './normalize';
export { intelligenceRules, supportingRules, ruleCounts } from './rules';
export type {
  ActivityEvidence, ActivityObligation, ActivitySlots, ConversationRelevance,
  IntelligenceCategory, IntelligenceMessage, IntelligenceContext, IntelligenceSuggestion,
  IntelligenceRule, IntelligenceAnalysis, IntelligenceCandidate, SpeechAct, SubjectHint,
} from './types';
