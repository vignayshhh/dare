// Circle Jail — post-court sentence state (visual layer).
// Client-side persisted state, mirroring the FriendshipCourtScreen /
// RoastJailScreen prototype precedent. Keeps the jail alive across
// navigation so it stays visible from the Events area.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type JailPrisoner = {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  colorSeed: number;
};

export type JailNote = {
  id: string;
  text: string;
  by: string;
  at: number;
  /** paper tint index for the pinned note */
  tint: number;
};

export type JailRose = {
  id: string;
  by: string;
  at: number;
};

export type JailReaction = {
  id: string;
  emoji: string;
  by: string;
  at: number;
};

export type JailEmote = {
  id: string;
  emoji: string;
  at: number;
};

export interface JailSession {
  id: string;
  circleId?: string;
  preview?: boolean;
  prisoner: JailPrisoner;
  crime: string;
  caseLabel: string;
  startedAt: number;
  sentenceMs: number;
  released: boolean;
  notes: JailNote[];
  roses: JailRose[];
  paperBalls: number;
  hugs: number;
  barTaps: number;
  reactions: JailReaction[];
  emotes: JailEmote[];
}

export const JAIL_SENTENCE_MS = 6 * 60 * 60 * 1000; // 6 hours
export const PREVIEW_JAIL_AVATAR_URL = '/images/feed-avatars/arjun.webp';

// Visual fixture only: never inserted into the Circle sentence ledger.
const createPreviewJail = (): JailSession => ({
  id: 'preview-arjun-jail', preview: true,
  prisoner: { id: 'preview-arjun', name: 'Arjun', avatarUrl: PREVIEW_JAIL_AVATAR_URL, colorSeed: 0 },
  crime: "he said '5 mins' while still at home", caseLabel: 'Late to biryani',
  startedAt: Date.now(), sentenceMs: 60 * 60 * 1000, released: false,
  notes: [], roses: [], paperBalls: 0, hugs: 0, barTaps: 0, reactions: [], emotes: [],
});

const MAX_NOTES = 40;
const MAX_REACTIONS = 30;
const MAX_EMOTES = 12;

const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

interface JailStore {
  session: JailSession | null;
  syncCase: (session: JailSession | null) => void;
  sentence: (prisoner: JailPrisoner, crime: string, caseLabel: string) => void;
  addNote: (text: string, by: string) => void;
  addRose: (by: string) => void;
  throwPaper: () => void;
  hug: () => void;
  tapBars: () => void;
  react: (emoji: string, by: string) => void;
  prisonerEmote: (emoji: string) => void;
  /** dev/testing helper — shortens the remaining sentence */
  shortenSentence: (remainingMs: number) => void;
  markReleased: () => void;
  clear: () => void;
}

function mutateSession(
  set: (fn: (state: { session: JailSession | null }) => object) => void,
  mutate: (session: JailSession) => Partial<JailSession>,
) {
  set((state) => {
    if (!state.session || state.session.released) return {};
    return { session: { ...state.session, ...mutate(state.session) } };
  });
}

export const useJailStore = create<JailStore>()(
  persist(
    (set, get) => ({
      session: createPreviewJail(),
      syncCase: (session) => set((state) => ({ session: session && state.session?.id === session.id ? { ...state.session, ...session, notes: state.session.notes, roses: state.session.roses, reactions: state.session.reactions, emotes: state.session.emotes, paperBalls: state.session.paperBalls, hugs: state.session.hugs, barTaps: state.session.barTaps } : session || (state.session?.preview ? state.session : createPreviewJail()) })),

      sentence: (prisoner, crime, caseLabel) => {
        const current = get().session;
        if (current?.circleId && Date.now() < current.startedAt + current.sentenceMs) return;
        set({
          session: {
            id: newId(),
            prisoner,
            crime,
            caseLabel,
            startedAt: Date.now(),
            sentenceMs: JAIL_SENTENCE_MS,
            released: false,
            notes: [],
            roses: [],
            paperBalls: 0,
            hugs: 0,
            barTaps: 0,
            reactions: [],
            emotes: [],
          },
        });
      },

      addNote: (text, by) =>
        mutateSession(set, (session) => ({
          notes: [
            ...session.notes,
            {
              id: newId(),
              text: text.trim().slice(0, 140),
              by,
              at: Date.now(),
              tint: session.notes.length % 5,
            },
          ].slice(-MAX_NOTES),
        })),

      addRose: (by) =>
        mutateSession(set, (session) => ({
          roses: [...session.roses, { id: newId(), by, at: Date.now() }],
        })),

      throwPaper: () =>
        mutateSession(set, (session) => ({
          paperBalls: session.paperBalls + 1,
        })),

      hug: () => mutateSession(set, (session) => ({ hugs: session.hugs + 1 })),

      tapBars: () =>
        mutateSession(set, (session) => ({ barTaps: session.barTaps + 1 })),

      react: (emoji, by) =>
        mutateSession(set, (session) => ({
          reactions: [
            ...session.reactions,
            { id: newId(), emoji, by, at: Date.now() },
          ].slice(-MAX_REACTIONS),
        })),

      prisonerEmote: (emoji) =>
        mutateSession(set, (session) => ({
          emotes: [
            ...session.emotes,
            { id: newId(), emoji, at: Date.now() },
          ].slice(-MAX_EMOTES),
        })),

      shortenSentence: (remainingMs) =>
        mutateSession(set, (session) => ({
          startedAt: session.circleId || session.preview ? session.startedAt : Date.now() - (session.sentenceMs - remainingMs),
        })),

      markReleased: () =>
        set((state) =>
          state.session && !state.session.preview && (!state.session.circleId || Date.now() >= state.session.startedAt + state.session.sentenceMs) ? { session: { ...state.session, released: true } } : {},
        ),

      clear: () => set((state) => state.session?.circleId && Date.now() < state.session.startedAt + state.session.sentenceMs ? {} : { session: createPreviewJail() }),
    }),
    {
      name: "dare-circle-jail",
      storage: createJSONStorage(() => localStorage),
      version: 6,
      migrate: (persistedState) => {
        const state = persistedState as Partial<JailStore>;
        return {
          ...state,
          session: state.session?.circleId ? state.session : createPreviewJail(),
        };
      },
    },
  ),
);
