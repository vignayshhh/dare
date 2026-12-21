'use client';

import { useEffect, useRef, useState } from 'react';
import { circlesService } from '@/middleware/services/circles.service';
import type { CircleChatMessage } from '@/middleware/services/circle-chat.service';
import { processMessage, type IntelligenceMessage, type IntelligenceSuggestion } from '@/services/intelligence';

type PendingRow = {
  id: string; circle_id: string; message_id: string; category: string; title: string; description: string;
  subject_id: string; proposer_id: string; status: string; created_at: string; expires_at: string; activity_id: string | null;
};

const asIntelligenceMessage = (row: CircleChatMessage): IntelligenceMessage => ({
  id: row.id, circleId: row.circle_id, authorId: row.author_id, authorName: row.author_name,
  body: row.body, createdAt: row.created_at, replyToId: row.reply_to_id ?? undefined,
});

export function useDarrenSession({ circleId, enabled, userId, members, messages, loading, version, settingVersion }: {
  circleId: string; enabled: boolean; userId: string; members: { id: string; name: string }[];
  messages: CircleChatMessage[]; loading: boolean; version: number; settingVersion: number;
}) {
  const [suggestions, setSuggestions] = useState<Record<string, IntelligenceSuggestion>>({});
  const [pending, setPending] = useState<Record<string, PendingRow>>({});
  const [preferences, setPreferences] = useState<{ analyzeMessages: boolean; mutedCategories: string[] } | null>(null);
  const [memberPrivacy, setMemberPrivacy] = useState<Record<string, { analyze_messages: boolean; muted_categories: string[] }>>({});
  const [privacyReady, setPrivacyReady] = useState(false);
  const [privacyRevision, setPrivacyRevision] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<Record<string, string>>({});
  const seen = useRef(new Set<string>());
  const initialized = useRef(false);
  const maxSeenSeq = useRef(0);
  const lastHydration = useRef<string | null>(null);
  const hydrationInputs = useRef({ messages, members });
  useEffect(() => { hydrationInputs.current = { messages, members }; }, [messages, members]);

  useEffect(() => {
    let alive = true;
    seen.current.clear(); initialized.current = false; maxSeenSeq.current = 0; lastHydration.current = null;
    setSuggestions({}); setPending({}); setDismissed([]); setPreferences(null); setMemberPrivacy({}); setPrivacyReady(false); setPrivacyRevision(null);
    if (!enabled) return;
    void Promise.all([circlesService.darrenPreferences(), circlesService.darrenMemberPrivacy(circleId)]).then(([prefs, rows]) => {
      if (alive) { setPreferences(prefs); setMemberPrivacy(Object.fromEntries(rows.map(row => [row.user_id, row]))); setPrivacyReady(true); setPrivacyRevision(settingVersion); }
    }).catch(() => { if (alive) setPreferences({ analyzeMessages: false, mutedCategories: [] }); });
    return () => { alive = false; };
  }, [circleId, enabled, userId, settingVersion]);

  useEffect(() => {
    if (!enabled || loading || !preferences || !privacyReady || privacyRevision !== settingVersion) return;
    const eligible = messages.filter(row => !row.demo && !row.delivery && !row.interaction_kind && row.body.trim());
    if (!initialized.current) {
      eligible.forEach(row => seen.current.add(row.id));
      maxSeenSeq.current = Math.max(0, ...eligible.map(row => row.seq));
      initialized.current = true;
      return;
    }
    const additions: IntelligenceSuggestion[] = [];
    if (seen.current.size > 500) seen.current = new Set(eligible.filter(row => seen.current.has(row.id)).map(row => row.id));
    const previousMaxSeq = maxSeenSeq.current;
    for (let index = 0; index < eligible.length; index++) {
      const row = eligible[index];
      if (seen.current.has(row.id)) continue;
      seen.current.add(row.id);
      maxSeenSeq.current = Math.max(maxSeenSeq.current, row.seq);
      if (row.seq <= previousMaxSeq) continue;
      const authorPrivacy = memberPrivacy[row.author_id];
      if (!authorPrivacy?.analyze_messages) continue;
      if (Date.now() - Date.parse(row.created_at) > 120_000) continue;
      const prior = eligible.slice(Math.max(0, index - 20), index)
        .filter(previous => memberPrivacy[previous.author_id]?.analyze_messages)
        .map(asIntelligenceMessage);
      const result = processMessage(asIntelligenceMessage(row), { recentMessages: prior, members });
      if (result && !authorPrivacy.muted_categories.includes(result.category) && ['promise', 'deal', 'dare', 'prediction'].includes(result.category)) additions.push(result);
    }
    if (additions.length) setSuggestions(current => Object.fromEntries([...Object.entries(current), ...additions.map(item => [item.messageId, item] as const)]));
  }, [enabled, loading, messages, preferences, memberPrivacy, privacyReady, privacyRevision, settingVersion, members, userId]);

  useEffect(() => {
    if (!enabled || !privacyReady || privacyRevision !== settingVersion || loading) return;
    // Hydrate once after initial chat load, then only on the existing Darren
    // broadcast version. Ordinary chat arrivals must not issue another read.
    const { messages: visibleMessages, members: visibleMembers } = hydrationInputs.current;
    const ids = visibleMessages.filter(row => !row.demo && !row.delivery && !row.interaction_kind).slice(-100).map(row => row.id);
    if (!ids.length) return;
    const hydrationKey = `${circleId}:${version}`;
    if (lastHydration.current === hydrationKey) return;
    lastHydration.current = hydrationKey;
    let alive = true;
    void circlesService.darrenSuggestions(circleId, ids).then(rows => {
      if (!alive) return;
      const values = rows as PendingRow[];
      setPending(Object.fromEntries(values.map(row => [row.message_id, row])));
      setSuggestions(current => {
        const added = values.filter(row => !current[row.message_id]).map(row => {
          const author = visibleMessages.find(message => message.id === row.message_id);
          const subject = visibleMembers.find(member => member.id === row.subject_id);
          return [row.message_id, {
            key: `${row.circle_id}:${row.message_id}:${row.category}`, ruleId: 'existing', messageId: row.message_id,
            circleId: row.circle_id, category: row.category, title: row.title, description: row.description,
            confidence: 100, reasons: ['Created from Circle conversation'], subjectId: row.subject_id,
            subjectName: subject?.name ?? author?.author_name ?? null, requiresSubjectSelection: false, expiresAt: row.expires_at,
          } as IntelligenceSuggestion] as const;
        });
        return added.length ? Object.fromEntries([...Object.entries(current), ...added]) : current;
      });
    }).catch(() => {});
    return () => { alive = false; };
  }, [circleId, enabled, privacyReady, privacyRevision, settingVersion, loading, version]);

  const claim = async (suggestion: IntelligenceSuggestion, subjectId: string | null) => {
    if (!subjectId) { setError(current => ({ ...current, [suggestion.messageId]: 'Choose a Circle member first.' })); return; }
    setBusyId(suggestion.messageId); setError(current => ({ ...current, [suggestion.messageId]: '' }));
    try {
      const row = await circlesService.claimDarrenSuggestion({ circleId, messageId: suggestion.messageId, category: suggestion.category, title: suggestion.title, description: suggestion.description, subjectId });
      setPending(current => ({ ...current, [suggestion.messageId]: row as PendingRow }));
    } catch (cause) { setError(current => ({ ...current, [suggestion.messageId]: cause instanceof Error ? cause.message : 'Could not create this suggestion.' })); }
    finally { setBusyId(null); }
  };
  const respond = async (suggestion: IntelligenceSuggestion, accept: boolean) => {
    const row = pending[suggestion.messageId];
    if (!row) return;
    setBusyId(suggestion.messageId); setError(current => ({ ...current, [suggestion.messageId]: '' }));
    try {
      const updated = await circlesService.respondDarrenSuggestion(row.id, accept ? 'accept' : 'decline');
      setPending(current => ({ ...current, [suggestion.messageId]: updated as PendingRow }));
    } catch (cause) { setError(current => ({ ...current, [suggestion.messageId]: cause instanceof Error ? cause.message : 'Could not respond.' })); }
    finally { setBusyId(null); }
  };
  const dismissClaim = async (suggestion: IntelligenceSuggestion) => {
    const row = pending[suggestion.messageId];
    if (!row) return;
    setBusyId(suggestion.messageId); setError(current => ({ ...current, [suggestion.messageId]: '' }));
    try {
      const updated = await circlesService.dismissDarrenSuggestion(row.id);
      setPending(current => ({ ...current, [suggestion.messageId]: updated as PendingRow }));
    } catch (cause) { setError(current => ({ ...current, [suggestion.messageId]: cause instanceof Error ? cause.message : 'Could not dismiss.' })); }
    finally { setBusyId(null); }
  };
  const muteCategory = async (suggestion: IntelligenceSuggestion) => {
    const mutedCategories = Array.from(new Set([...(preferences?.mutedCategories ?? []), suggestion.category]));
    try {
      await circlesService.setDarrenPreferences({ analyzeMessages: preferences?.analyzeMessages ?? false, mutedCategories });
      setPreferences(current => current ? { ...current, mutedCategories } : current);
      setDismissed(current => [...current, suggestion.messageId]);
    } catch (cause) { setError(current => ({ ...current, [suggestion.messageId]: cause instanceof Error ? cause.message : 'Could not save your preference.' })); }
  };
  return { suggestions, pending, dismissed, busyId, error, claim, respond, dismissClaim, muteCategory, ignore: (id: string) => setDismissed(current => [...current, id]) };
}
