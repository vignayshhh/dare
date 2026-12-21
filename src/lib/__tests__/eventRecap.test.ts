import { buildEventRecapMoments, countEventMoments, summarizeEventResults, isEventResultResolved } from "@/lib/eventRecap";
import type { EventActivity } from "@/backend/types/circleEvents";

const activity = (overrides: Partial<EventActivity>): EventActivity => ({
  id: "activity", eventId: "event-1", sourceKind: "interaction", sourceId: null,
  activityKind: "prediction", actorId: null, chapter: "before", scheduleRevision: 1,
  occurredAt: "2026-10-19T00:00:00Z", metadata: {}, ...overrides,
});

describe("event recap summaries", () => {
  it("recognizes completed results while respecting explicitly reopened interactions", () => {
    expect(isEventResultResolved(activity({ metadata: { result: "completed" } }))).toBe(true);
    expect(isEventResultResolved(activity({ metadata: { status: "fulfilled" } }))).toBe(true);
    expect(isEventResultResolved(activity({ metadata: { resolved: false, result: "completed" } }))).toBe(false);
    expect(isEventResultResolved(activity({ chapter: "after", metadata: { status: "open" } }))).toBe(false);
  });
  it("keeps resolved and unresolved interaction outcomes separate", () => {
    expect(summarizeEventResults([
      activity({ id: "open", metadata: {} }),
      activity({ id: "closed", chapter: "after", metadata: { outcome: "Rahul" } }),
      activity({ id: "dare", activityKind: "dare", chapter: "after", metadata: { resolved: true } }),
    ])).toEqual([
      { kind: "prediction", resolved: 1, unresolved: 1 },
      { kind: "dare", resolved: 1, unresolved: 0 },
    ]);
  });

  it("counts only memories with persisted media references", () => {
    expect(countEventMoments([{ mediaUrl: "image.jpg" }, {}, { mediaUrl: "voice.webm" }])).toBe(2);
  });

  it("keeps recap moments in their recorded chapters", () => {
    const moments = buildEventRecapMoments([
      { id: "photo", sourceId: "photo", title: "Cake", createdAt: "2026-10-19T02:00:00Z", mediaUrl: "cake.jpg", mediaType: "image" as const },
      { id: "legacy", title: "Saved memory", createdAt: "2026-10-19T03:00:00Z", mediaUrl: "saved.jpg", mediaType: "image" as const },
    ], [
      activity({ id: "a-photo", sourceId: "photo", chapter: "during", metadata: { mediaUrl: "cake.jpg" } }),
    ]);
    expect(moments.find((item) => item.id === "photo")?.chapter).toBe("during");
    expect(moments.find((item) => item.id === "legacy")?.chapter).toBe("after");
  });
});
