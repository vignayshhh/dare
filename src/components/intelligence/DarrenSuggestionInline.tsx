'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { IntelligenceSuggestion } from '@/services/intelligence';
import './darren-suggestion.css';

export type DarrenClaim = {
  id: string;
  suggestionKey: string;
  status: 'claimed' | 'awaiting_confirmation' | 'accepted' | 'declined' | 'dismissed' | 'expired';
  proposerId: string;
  proposerName: string;
  subjectId: string;
  subjectName: string;
};

export function DarrenSuggestionInline({ suggestion, claim, members, currentUserId, now, busy, error, showPreference, onCreate, onIgnore, onPreference, onDecision, onDismissClaim }: {
  suggestion: IntelligenceSuggestion;
  claim?: DarrenClaim;
  members: { id: string; name: string }[];
  currentUserId: string;
  now: number;
  busy: boolean;
  error?: string;
  showPreference: boolean;
  onCreate: (subjectId: string | null) => void;
  onIgnore: () => void;
  onPreference: () => void;
  onDecision: (accept: boolean) => void;
  onDismissClaim: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('');
  const canCreate = !claim && Date.parse(suggestion.expiresAt) > now;
  const waiting = claim?.status === 'claimed' || claim?.status === 'awaiting_confirmation';
  return <div className="darren-inline" data-darren-message-id={suggestion.messageId}>
    <Image src="/avatars/darren-soft-menace.svg" alt="" width={36} height={36} className="darren-inline-avatar" />
    <div className="darren-inline-body">
      <button type="button" className="darren-inline-header" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        <span><strong>Darren noticed something 👀</strong><small>{suggestion.category} · {Math.round(suggestion.confidence)}% match</small></span>
        <span aria-hidden="true">{expanded ? '−' : '+'}</span>
      </button>
      {expanded && <div className="darren-inline-detail">
        <p className="darren-inline-explanation">This sounds like a {suggestion.category}. Darren checked the recent conversation on this device; no message is sent to an AI service.</p>
        <strong>{suggestion.title}</strong>
        <p>{suggestion.description}</p>
        {claim ? <p className="darren-inline-status" role="status">
          {waiting ? `Awaiting ${claim.subjectName}'s confirmation. ${claim.proposerName} created this suggestion.` : claim.status === 'accepted' ? `${claim.subjectName} accepted.` : claim.status === 'declined' ? `${claim.subjectName} declined.` : claim.status === 'dismissed' ? 'The message author dismissed this suggestion.' : 'This suggestion expired.'}
        </p> : !canCreate ? <p className="darren-inline-status">This suggestion expired.</p> : null}
        {waiting && claim?.subjectId === currentUserId && <div className="darren-inline-actions"><button type="button" disabled={busy} onClick={() => onDecision(true)}>Accept</button><button type="button" disabled={busy} onClick={() => onDecision(false)}>Decline</button></div>}
        {waiting && showPreference && <button type="button" className="darren-inline-preference" disabled={busy} onClick={onDismissClaim}>Dismiss this suggestion for everyone</button>}
        {canCreate && <>
          {suggestion.requiresSubjectSelection && <label className="darren-inline-subject">Who should confirm this?
            <select value={selectedSubject} onChange={event => setSelectedSubject(event.target.value)}>
              <option value="">Choose a Circle member</option>
              {members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
            </select>
          </label>}
          <div className="darren-inline-actions"><button type="button" disabled={busy || (suggestion.requiresSubjectSelection && !selectedSubject)} onClick={() => onCreate(suggestion.requiresSubjectSelection ? selectedSubject : suggestion.subjectId)}>Create</button><button type="button" disabled={busy} onClick={onIgnore}>Ignore</button></div>
        </>}
        {showPreference && <button type="button" className="darren-inline-preference" onClick={onPreference}>Don’t suggest this type from my messages again</button>}
        {error && <p className="darren-inline-error" role="alert">{error}</p>}
      </div>}
    </div>
  </div>;
}
