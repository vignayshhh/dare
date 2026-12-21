export type IntelligenceCategory = 'promise' | 'deal' | 'dare' | 'prediction' | 'rumour' | 'verdict';
export type IntelligenceLanguage = 'english' | 'tanglish';
export type SubjectHint = 'speaker' | 'mention' | 'reply' | 'unknown';
export type SpeechAct = 'commitment' | 'offer' | 'exchange' | 'challenge' | 'acceptance' | 'forecast' | 'unverified_report' | 'report' | 'collective_judgment' | 'request' | 'acknowledgement' | 'joke' | 'ordinary';
export type ConversationRelevance = 'social' | 'routine' | 'uncertain';

export interface ActivitySlots {
  linguisticProposer: string | null;
  commitmentSubject: string | null;
  actor: string | null;
  recipient: string | null;
  action: string | null;
  object: string | null;
  condition: string | null;
  outcome: string | null;
  topic: string | null;
  deadline: { phrase: string; resolvedAt: string | null } | null;
}

export interface ActivityEvidence {
  messageId: string;
  source: 'message' | 'reply';
  normalizedText: string;
  role: 'speech_act' | 'action' | 'condition' | 'context';
  spans?: [number, number][];
  ruleId: string | null;
  description: string;
}

export interface ActivityObligation {
  participantId: string | null;
  participantName: string | null;
  participantSource: SubjectHint;
  action: string | null;
  condition: string | null;
}

export interface IntelligenceMessage {
  id: string;
  circleId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt?: string;
  replyToId?: string | null;
}

export interface IntelligenceContext {
  recentMessages?: IntelligenceMessage[];
  members?: { id: string; name: string }[];
  existingSuggestionKeys?: string[];
  existingActivityMessageIds?: string[];
}

export interface IntelligenceSuggestion {
  key: string;
  ruleId: string;
  messageId: string;
  circleId: string;
  category: IntelligenceCategory;
  title: string;
  description: string;
  confidence: number;
  reasons: string[];
  subjectId: string | null;
  subjectName: string | null;
  requiresSubjectSelection: boolean;
  expiresAt: string;
  intent?: Pick<IntelligenceCandidate, 'speechAct' | 'relevance' | 'slots' | 'evidence' | 'obligations'>;
}

export interface IntelligenceRule {
  /** Semantic identifier: never depends on array position. */
  id: string;
  category: IntelligenceCategory;
  language: IntelligenceLanguage;
  pattern: RegExp;
  strength: 'strong' | 'supporting';
  subjectHint: SubjectHint;
  evidence: string;
}

export interface IntelligenceCandidate {
  category: IntelligenceCategory;
  speechAct: SpeechAct;
  relevance: ConversationRelevance;
  slots: ActivitySlots;
  evidence: ActivityEvidence[];
  obligations: ActivityObligation[];
  confidence: number;
  ruleIds: string[];
  reasons: string[];
  subjectId: string | null;
  subjectName: string | null;
  subjectSource: SubjectHint;
  suppressedBy: string[];
}

export interface IntelligenceAnalysis {
  normalized: string;
  tokens: string[];
  observedSpeechAct: SpeechAct;
  matchedRules: { id: string; category: IntelligenceCategory; language: IntelligenceLanguage; strength: IntelligenceRule['strength']; subjectHint: SubjectHint }[];
  candidates: IntelligenceCandidate[];
  selectedCandidate: IntelligenceCandidate | null;
  suppressionReasons: string[];
  suggestion: IntelligenceSuggestion | null;
}
