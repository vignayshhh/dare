'use client';

import { useState } from 'react';
import { CourtStickman } from '../court/CourtStickman';
import { useCirclesStore } from '@/stores/useCirclesStore';
import type { CircleJailCase } from '@/stores/useCircleJailStore';
import { ArrowUpRight } from 'lucide-react';
import { PREVIEW_JAIL_AVATAR_URL } from '@/stores/useJailStore';

export function CircleChatJailCard({ item, userId, now, onVote, onOpen, previewName, previewAvatar, sourceMessage }: {
  item?: CircleJailCase; userId: string; now: number;
  previewName?: string;
  previewAvatar?: string;
  sourceMessage?: { author_id: string; author_name: string; body: string };
  onVote: (id: string, send: boolean) => Promise<unknown>; onOpen: () => void;
}) {
  const member = useCirclesStore(s => s.circles.find(c => c.id === item?.circle_id)?.members.find(m => m.id === item?.target_id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = previewName || member?.name || 'Circle member';
  if (!item) return <div className="chat-jail-card" data-testid="circle-jail-card"><strong>Jail vote</strong><button onClick={onOpen}>View vote</button></div>;
  const yes = Object.values(item.votes).filter(Boolean).length;
  const no = Object.values(item.votes).filter(v => !v).length;
  const totalVoters = item.eligible_ids.length;
  const jailed = item.status === 'jailed' && Date.parse(item.sentenced_until || '') > now;
  const open = item.status === 'open' && Date.parse(item.closes_at) > now;
  const canVote = open && item.eligible_ids.includes(userId);
  const sourceText = sourceMessage?.body || item.reason;
  const vote = async (send: boolean) => {
    if (busy || !canVote) return;
    setBusy(true); setError('');
    try { await onVote(item.id, send); } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your vote. Try again.'); }
    finally { setBusy(false); }
  };
  return <div className="chat-jail-card" data-testid={previewName ? "circle-jail-preview-card" : "circle-jail-card"} onPointerDown={e => e.stopPropagation()} onContextMenu={e => e.stopPropagation()}>
    <div className="chat-jail-content"><div className="chat-jail-copy"><div className="chat-jail-topline"><span className="chat-jail-kicker">Circle Jail</span></div><strong>{jailed ? `${name} has been sent to jail.` : `Should ${name} be sent to jail?`}</strong><p className="chat-jail-reason">“{sourceText}”</p></div>
      <div className="chat-jail-visual"><div className="chat-jail-scene" aria-label={`${name} behind jail bars`}><div className="chat-jail-prisoner"><CourtStickman name={name} avatarUrl={previewAvatar || member?.avatar} portraitUrl={previewName ? previewAvatar : undefined} userId={previewName ? undefined : item.target_id} size={previewName ? 44 : 36} color="#fb625b" defeated showName={false} /><span className="chat-jail-prisoner-name">{name}</span></div><div className="chat-jail-bars" aria-hidden="true" /></div><span className="chat-jail-duration">1 hour</span></div>
    </div>
    <p className="chat-jail-tally">{jailed ? `${name} is in Circle jail.` : open ? `${yes} of ${totalVoters} votes needed` : item.status === 'jailed' ? `${name} is free again.` : 'Case closed. Forgiven by the Circle.'}</p>
    {jailed ? <button className="chat-jail-visit" onClick={onOpen}>{previewName ? 'See him in jail' : 'View jail case'} <ArrowUpRight size={17} /></button> : <div className="chat-jail-votes"><button aria-label="Send" disabled={!canVote || busy} aria-pressed={item.votes[userId] === true} onClick={() => void vote(true)}>Send <span>{yes}</span></button><button aria-label="Forgive" disabled={!canVote || busy} aria-pressed={item.votes[userId] === false} onClick={() => void vote(false)}>Forgive <span>{no}</span></button></div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

export function DemoCircleChatJailCard({ circleId, userId, now, sourceMessage, onOpen }: { circleId: string; userId: string; now: number; sourceMessage?: { author_id: string; author_name: string; body: string }; onOpen: () => void }) {
  const item: CircleJailCase = {
    id: 'demo-chat-jail-case', circle_id: circleId, creator_id: 'demo-maya', target_id: 'demo-arjun',
    reason: "Again '5 mins'? Straight to jail.", source_message_id: 'demo-chat-five-minutes',
    status: 'jailed', votes: { 'demo-maya': true, 'demo-zoe': true }, eligible_ids: ['demo-maya', 'demo-zoe', userId],
    closes_at: new Date(now).toISOString(), sentenced_until: new Date(now + 3600000).toISOString(), resolved_at: new Date(now).toISOString(), created_at: new Date(now).toISOString(),
  };
  return <div className="chat-jail-demo" data-testid="circle-jail-demo">
    <CircleChatJailCard item={item} sourceMessage={sourceMessage} userId={userId} now={now} previewName="Arjun" previewAvatar={PREVIEW_JAIL_AVATAR_URL} onOpen={onOpen} onVote={async () => {}} />
  </div>;
}
