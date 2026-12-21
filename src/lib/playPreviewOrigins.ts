import { openCardSource } from "./cardSource";
import { getActiveCircleId } from "./circleContext";

// The Play source rows and the corresponding Feed fixtures share these details.
export const encoreStory = {
  id: "sample-story-maya", kind: "story", author: "Maya", body: "One more song.",
  thumbnail: "/images/highlights/maya-rooftop.webp", createdAt: "2026-11-04T12:00:00Z",
} as const;

export const streetFoodPost = {
  id: "preview-after", kind: "post", author: "Riya",
  body: "We said one pani puri. Three plates later, we were planning a trip.",
  thumbnail: "/images/moments-previews/street-food.webp",
} as const;

export function getPlayPreviewOrigin(cardId: string) {
  if (cardId === "local-preview-prediction-rooftop-story") return encoreStory;
  if (cardId === "local-preview-deal-pani-puri-post") {
    const tonight = new Date();
    tonight.setHours(21, 0, 0, 0);
    return { ...streetFoodPost, createdAt: tonight.toISOString() };
  }
}

export function openPlayPreviewOrigin(cardId: string) {
  const source = getPlayPreviewOrigin(cardId);
  const circleId = getActiveCircleId();
  if (circleId && source) openCardSource({ kind: source.kind, id: source.id, circleId });
}
