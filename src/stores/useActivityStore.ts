import { create } from "zustand";
import { apiFetch } from "@/lib/apiClient";
import type { ActivityPage, ActivityPlayItem, ActivitySection, ActivitySocialItem } from "@/types/activity";

type CacheEntry = { social?: ActivityPage<ActivitySocialItem>; play?: ActivityPage<ActivityPlayItem>; loadedAt: number };
type ActivityResponse<T> = { ok?: boolean; data?: ActivityPage<T> } | ActivityPage<T>;
const cache = new Map<string, CacheEntry>();
const TTL_MS = 30_000;
function page<T>(response: ActivityResponse<T>): ActivityPage<T> {
  return "data" in response && response.data ? response.data : response as ActivityPage<T>;
}

type ActivityState = {
  social: ActivityPage<ActivitySocialItem>;
  play: ActivityPage<ActivityPlayItem>;
  loading: boolean;
  error: string | null;
  scope: string | null;
  load: (userId: string, circleId: string, section?: ActivitySection, refresh?: boolean) => Promise<void>;
  markRead: (section: ActivitySection, keys?: string[]) => Promise<void>;
  clear: () => void;
};
const emptySocial: ActivityPage<ActivitySocialItem> = { items: [], unreadCount: 0, hasMore: false };
const emptyPlay: ActivityPage<ActivityPlayItem> = { items: [], unreadCount: 0, hasMore: false };

export const useActivityStore = create<ActivityState>((set, get) => ({
  social: emptySocial, play: emptyPlay, loading: false, error: null, scope: null,
  load: async (userId, circleId, section, refresh = false) => {
    const scope = `${userId}:${circleId}`; const cached = cache.get(scope);
    if (!refresh && cached && Date.now() - cached.loadedAt < TTL_MS) {
      set({ scope, social: cached.social || emptySocial, play: cached.play || emptyPlay, loading: false, error: null });
      if (!section || cached[section]) return;
    }
    set({ loading: true, error: null, scope });
    try {
      const targets: ActivitySection[] = section ? [section] : ["social", "play"];
      const result = { ...(cached || { loadedAt: Date.now() }) } as CacheEntry;
      await Promise.all(targets.map(async (target) => {
        const response = await apiFetch<ActivityResponse<ActivitySocialItem | ActivityPlayItem>>(`/api/activity?section=${target}&limit=30`);
        (result as any)[target] = page(response as any);
      }));
      result.loadedAt = Date.now(); cache.set(scope, result);
      if (get().scope === scope) set({ social: result.social || emptySocial, play: result.play || emptyPlay, loading: false, error: null });
    } catch (error) {
      if (get().scope === scope) set({ loading: false, error: error instanceof Error ? error.message : "Unable to load Activity" });
    }
  },
  markRead: async (section, keys) => {
    const scope = get().scope; if (!scope) return;
    await apiFetch("/api/activity", { method: "POST", body: JSON.stringify({ section, keys }) });
    const existing = cache.get(scope); if (!existing) return;
    if (section === "social" && existing.social) existing.social = { ...existing.social, unreadCount: 0, items: existing.social.items.map((item) => ({ ...item, unread: false })) };
    if (section === "play" && existing.play) existing.play = { ...existing.play, unreadCount: 0, items: existing.play.items.map((item) => ({ ...item, unread: false })) };
    cache.set(scope, existing); set({ social: existing.social || emptySocial, play: existing.play || emptyPlay });
  },
  clear: () => { cache.clear(); set({ social: emptySocial, play: emptyPlay, scope: null, error: null }); },
}));
