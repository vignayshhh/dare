import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type WeekHighlightKind =
  | "truth"
  | "prediction"
  | "deal"
  | "rumour"
  | "promise"
  | "custom";

export type WeekHighlightResolution =
  | "prediction-happened" | "prediction-didnt"
  | "deal-won" | "deal-lost" | "deal-progress"
  | "rumour-confirmed" | "rumour-false"
  | "promise-kept" | "promise-broken"
  | "custom-closed";

export type WeekHighlightPerson = {
  id?: string;
  name: string;
  avatar?: string;
};

export type WeekHighlight = {
  id: string;
  circleId: string;
  sourceId: string;
  kind: WeekHighlightKind;
  statement: string;
  actor: WeekHighlightPerson;
  action: string;
  target: WeekHighlightPerson;
  targetType?: "person" | "group" | "topic";
  sourceSection: "upcoming" | "happened";
  resolution?: WeekHighlightResolution;
  addedAt: string;
  isMock?: boolean;
};

type WeekHighlightsState = {
  highlights: WeekHighlight[];
  addHighlight: (highlight: Omit<WeekHighlight, "id" | "addedAt">) => void;
  removeHighlight: (circleId: string, sourceId: string) => void;
};

export const useWeekHighlightsStore = create<WeekHighlightsState>()(
  persist(
    (set) => ({
      highlights: [],
      addHighlight: (highlight) =>
        set((state) => {
          const id = `${highlight.circleId}:${highlight.kind}:${highlight.sourceId}`;
          const next: WeekHighlight = {
            ...highlight,
            id,
            addedAt: new Date().toISOString(),
          };
          return {
            highlights: [
              next,
              ...state.highlights.filter((item) => item.id !== id),
            ].slice(0, 60),
          };
        }),
      removeHighlight: (circleId, sourceId) =>
        set((state) => ({
          highlights: state.highlights.filter(
            (item) => item.circleId !== circleId || item.sourceId !== sourceId,
          ),
        })),
    }),
    {
      name: "dare-week-highlights-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ highlights: state.highlights }),
    },
  ),
);
