import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type FriendsHighlight = {
  id: string;
  circleId: string;
  isPreview?: boolean;
  sourceKind: "feed" | "circle-chat";
  sourceId: string;
  conversationId?: string;
  imageUrl: string;
  caption: string;
  author: {
    id?: string;
    name: string;
    avatar?: string;
  };
  addedAt: string;
};

type FriendsHighlightsState = {
  highlights: FriendsHighlight[];
  addHighlight: (highlight: Omit<FriendsHighlight, "id" | "addedAt">) => void;
};

export const useFriendsHighlightsStore = create<FriendsHighlightsState>()(
  persist(
    (set) => ({
      highlights: [],
      addHighlight: (highlight) =>
        set((state) => {
          const id = `${highlight.circleId}:${highlight.sourceKind}:${highlight.sourceId}`;
          const next: FriendsHighlight = {
            ...highlight,
            id,
            addedAt: new Date().toISOString(),
          };
          return {
            highlights: [next, ...state.highlights.filter((item) => item.id !== id)].slice(0, 60),
          };
        }),
    }),
    {
      name: "dare-friends-highlights-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ highlights: state.highlights }),
    },
  ),
);
