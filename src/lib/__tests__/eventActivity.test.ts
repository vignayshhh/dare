import { activitiesForChapter, mergeEventActivities, toEventActivity } from "@/lib/eventActivity";

const item = (id: string, at: string, chapter = "before" as const) => ({
  id, eventId: "event-1", kind: "moment" as const, chapter, scheduleRevision: 1,
  occurredAt: at, source: { kind: "posts", id },
});

describe("Event activity projection", () => {
  it("deduplicates realtime and paginated items while retaining newer fields", () => {
    const merged = mergeEventActivities([item("a", "2026-01-01T00:00:00Z")], [{ ...item("a", "2026-01-01T00:00:00Z"), body: "updated" }, item("b", "2026-01-02T00:00:00Z")]);
    expect(merged.map((x) => x.id)).toEqual(["a", "b"]);
    expect(merged[0].body).toBe("updated");
  });

  it("maps unknown rows safely and preserves chapter", () => {
    const mapped = toEventActivity({ id: "x", event_id: "e", activity_kind: "not-real", chapter: "after", created_at: "2026-01-01T00:00:00Z" });
    expect(mapped.kind).toBe("update");
    expect(mapped.chapter).toBe("after");
    expect(activitiesForChapter([mapped], "after")).toHaveLength(1);
  });
});
