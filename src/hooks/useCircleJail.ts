'use client';
import { useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useCirclesStore } from '@/stores/useCirclesStore';
import { syncCircleJailRoom, useCircleJailStore, type CircleJailCase } from '@/stores/useCircleJailStore';

export function useCircleJail(requestedCircleId?: string | null) {
  const activeId = useCirclesStore(s => s.activeId);
  const circleId = requestedCircleId === undefined ? activeId : requestedCircleId;
  const epoch = useCirclesStore(s => s.circles.find(c => c.id === circleId)?.chatEpoch);
  const state = useCircleJailStore();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);
  useEffect(() => {
    if (!circleId) return;
    return retainCircleJail(circleId, epoch);
  }, [circleId, epoch]);
  const cases = state.circleId === circleId ? state.cases : EMPTY_CASES;
  const activeCase = cases.find(c => c.status === 'jailed' && Date.parse(c.sentenced_until || '') > now) || null;
  return { cases, activeCase, now, loading: state.loading || state.circleId !== circleId, error: state.circleId === circleId ? state.error : '', refresh: () => circleId ? state.refresh(circleId) : Promise.resolve(), vote: state.vote, createFromMessage: state.createFromMessage };
}
const EMPTY_CASES: CircleJailCase[] = [];
const subscriptions = new Map<string, { count: number; stop: () => void }>();
function retainCircleJail(circleId: string, epoch?: string) {
  const key = `${circleId}:${epoch || ''}`;
  const previous = subscriptions.get(key);
  if (previous) { previous.count++; return () => release(key); }
  const refresh = () => { void useCircleJailStore.getState().refresh(circleId); };
  refresh();
  const client = getSupabaseBrowserClient();
  const channel = epoch ? client.channel(`circle-jail:${circleId}:${epoch}`, { config: { private: true } }).on('broadcast', { event: 'jail' }, ({ payload }) => { if (payload?.case) useCircleJailStore.getState().receive(payload.case as CircleJailCase); }).on('broadcast', { event: 'rotate' }, () => { const owner = useCirclesStore.getState().userId; if (owner) void useCirclesStore.getState().load(owner); }).subscribe(status => { if (status === 'SUBSCRIBED') refresh(); }) : null;
  const timer = window.setInterval(() => { if (!document.hidden) refresh(); }, 15000);
  const visibility = () => { if (!document.hidden) refresh(); };
  document.addEventListener('visibilitychange', visibility);
  subscriptions.set(key, { count: 1, stop: () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', visibility); if (channel) void client.removeChannel(channel); } });
  syncCircleJailRoom(useCircleJailStore.getState().cases, circleId);
  return () => release(key);
}
function release(key: string) {
  const entry = subscriptions.get(key);
  if (entry && --entry.count === 0) { entry.stop(); subscriptions.delete(key); }
}
