import { create } from 'zustand';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { createUuid } from '@/utils/uuid';
import type { ChatSource } from '@/lib/chatContext';
import { useCirclesStore } from './useCirclesStore';
import { useJailStore } from './useJailStore';

export type CircleJailCase = { id: string; circle_id: string; creator_id: string; target_id: string; reason: string; source_message_id: string | null; status: 'open' | 'jailed' | 'dismissed'; votes: Record<string, boolean>; eligible_ids: string[]; closes_at: string; sentenced_until: string | null; resolved_at: string | null; created_at: string };
type State = { circleId: string | null; cases: CircleJailCase[]; loading: boolean; error: string; receive: (item: CircleJailCase) => void; refresh: (circleId: string) => Promise<void>; vote: (id: string, send: boolean) => Promise<CircleJailCase>; createFromMessage: (source: ChatSource) => Promise<CircleJailCase> };

export function syncCircleJailRoom(cases: CircleJailCase[], circleId: string) {
  const circles = useCirclesStore.getState();
  if (circles.activeId !== circleId) return;
  const circle = circles.circles.find(c => c.id === circleId);
  const item = cases.find(c => c.status === 'jailed' && Date.parse(c.sentenced_until || '') > Date.now());
  if (!item) { useJailStore.getState().syncCase(null); return; }
  const member = circle?.members.find(m => m.id === item.target_id);
  const startedAt = Date.parse(item.resolved_at || '') || Date.parse(item.sentenced_until!) - 3600000;
  useJailStore.getState().syncCase({ id: item.id, circleId, prisoner: { id: item.target_id, name: member?.name || 'Circle member', avatarUrl: member?.avatar, colorSeed: Math.max(0, circle?.members.findIndex(m => m.id === item.target_id) || 0) }, crime: item.reason, caseLabel: 'Circle vote', startedAt, sentenceMs: Date.parse(item.sentenced_until!) - startedAt, released: false, notes: [], roses: [], paperBalls: 0, hugs: 0, barTaps: 0, reactions: [], emotes: [] });
}

export const useCircleJailStore = create<State>((set, get) => ({
  circleId: null, cases: [], loading: false, error: '',
  receive(item) {
    if (item.circle_id !== get().circleId) return;
    const cases = [item, ...get().cases.filter(c => c.id !== item.id)];
    set({ cases }); syncCircleJailRoom(cases, item.circle_id);
  },
  async refresh(circleId) {
    if (get().circleId !== circleId) { set({ circleId, cases: [], error: '', loading: true }); useJailStore.getState().syncCase(null); }
    const { data, error } = await getSupabaseBrowserClient().from('circle_jail_cases').select('*').eq('circle_id', circleId).order('created_at', { ascending: false }).limit(100);
    if (get().circleId !== circleId) return;
    if (error) { set({ error: error.message, loading: false }); return; }
    const cases = (data || []) as CircleJailCase[];
    set({ cases, error: '', loading: false }); syncCircleJailRoom(cases, circleId);
  },
  async vote(id, send) {
    const { data, error } = await getSupabaseBrowserClient().rpc('vote_circle_jail_case', { p_case: id, p_guilty: send });
    if (error) throw new Error(error.message);
    const item = data as CircleJailCase; get().receive(item); return item;
  },
  async createFromMessage(source) {
    if (source.demo || !source.id || !source.author_id) throw new Error('Choose a real Circle message to start a jail vote.');
    const { data, error } = await getSupabaseBrowserClient().rpc('create_circle_jail_case', { p_id: createUuid(), p_circle: source.circle_id, p_target: source.author_id, p_reason: source.body.trim().slice(0, 280) || 'The Circle is judging this photo.', p_source: source.id });
    if (error) throw new Error(error.message);
    const item = data as CircleJailCase; get().receive(item); return item;
  },
}));
