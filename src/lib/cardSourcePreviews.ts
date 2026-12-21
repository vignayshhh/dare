import type { CardSourcePreview, CardSourceRef } from './cardSource';
import { getActiveCircleId } from './circleContext';
import { groupChatPlayCards } from './groupChatShowcase';

// These examples belong only to the existing local preview cards. They never
// query Supabase, create content, or masquerade as navigable production sources.
const refs: Record<string, CardSourceRef> = {
  'local-promise-tug-preview': { kind: 'post', id: 'local-source-goa-post', circleId: 'local-card-preview' },
  'local-prediction-card-preview': { kind: 'story', id: 'local-source-goa-story', circleId: 'local-card-preview' },
  'local-rumour-card-preview': { kind: 'message', id: 'local-source-crush-message', circleId: 'local-card-preview' },
  'local-deal-source-preview': { kind: 'post', id: 'local-source-gym-post', circleId: 'local-card-preview' },
  'local-completed-promise-preview': { kind: 'post', id: 'local-source-goa-post', circleId: 'local-card-preview' },
  'local-completed-prediction-preview': { kind: 'story', id: 'local-source-goa-story', circleId: 'local-card-preview' },
  'local-completed-prediction-missed-preview': { kind: 'message', id: groupChatPlayCards.prediction.sourceId, circleId: 'local-card-preview' },
  'local-completed-rumour-preview': { kind: 'message', id: 'local-source-crush-message', circleId: 'local-card-preview' },
  'local-completed-rumour-false-preview': { kind: 'message', id: 'local-source-crush-message', circleId: 'local-card-preview' },
  'local-completed-deal-preview': { kind: 'post', id: 'local-source-gym-post', circleId: 'local-card-preview' },
  'local-completed-deal-lost-preview': { kind: 'message', id: groupChatPlayCards.deal.sourceId, circleId: 'local-card-preview' },
};

export function getPreviewCardSourceRef(cardId: string): CardSourceRef | undefined {
  const sample = cardId === groupChatPlayCards.prediction.playId || cardId === 'local-completed-prediction-missed-preview' ? groupChatPlayCards.prediction
    : cardId === groupChatPlayCards.deal.playId || cardId === 'local-completed-deal-lost-preview' ? groupChatPlayCards.deal : null;
  if (sample) return { kind: 'message', id: sample.sourceId, circleId: getActiveCircleId() || 'local-card-preview' };
  return cardId.startsWith('local-completed-') || process.env.NODE_ENV === 'development' ? refs[cardId] : undefined;
}

export function getPreviewCardSource(cardId: string): CardSourcePreview | undefined {
  const source = getPreviewCardSourceRef(cardId);
  if (!source) return undefined;
  if (cardId === groupChatPlayCards.prediction.playId || cardId === groupChatPlayCards.deal.playId || cardId === 'local-completed-prediction-missed-preview' || cardId === 'local-completed-deal-lost-preview') {
    const sample = cardId === groupChatPlayCards.prediction.playId || cardId === 'local-completed-prediction-missed-preview' ? groupChatPlayCards.prediction : groupChatPlayCards.deal;
    return { ...source, author: sample.sourceAuthor, body: sample.sourceText, createdAt: new Date().toISOString(), available: true };
  }
  if (cardId === 'local-deal-source-preview' || cardId === 'local-completed-deal-preview' || cardId === 'local-completed-deal-lost-preview') return {
    ...source, author: 'Arjun', body: 'Tomorrow, 7 AM. No more skipping the gym.',
    createdAt: '2026-11-06T18:30:00.000Z', available: false,
  };
  const now = new Date();
  const today = new Date(now);
  today.setMinutes(Math.max(0, today.getMinutes() - 5), 0, 0);
  if (source.kind === 'post') return {
    ...source, author: 'Mira', body: 'Same crew. Goa next. Who is finally booking the tickets?',
    createdAt: today.toISOString(), thumbnail: '/images/events/rooftop.jpg', available: false,
  };
  if (source.kind === 'story') return {
    ...source, author: 'Arjun', body: 'Goa plan? I am definitely coming this time.',
    createdAt: new Date(now.getTime() - 2 * 86_400_000).toISOString(),
    expiresAt: new Date(now.getTime() - 86_400_000).toISOString(),
    thumbnail: '/images/events/after-night.jpg', available: false,
  };
  return {
    ...source, author: 'Isha', body: 'Someone looked way too happy when Arjun joined the call. Just saying.',
    createdAt: today.toISOString(), available: false,
  };
}
