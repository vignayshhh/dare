import { mapCircleEvent } from "@/backend/types/circleEvents";

describe("event organizer recovery contract", () => {
  it("maps organizer ownership from the event row", () => {
    const event = mapCircleEvent({
      id: "event-1",
      circle_id: "circle-1",
      creator_id: "creator-1",
      organizer_id: "member-2",
      name: "Birthday",
      starts_at: null,
      schedule_revision: 1,
      version: 4,
      lifecycle: "scheduled",
    });
    expect(event.organizerId).toBe("member-2");
  });

  it("falls back to creator for legacy rows without an organizer", () => {
    const event = mapCircleEvent({
      id: "event-2",
      circle_id: "circle-1",
      creator_id: "creator-1",
      name: "Trip",
      starts_at: null,
      schedule_revision: 1,
      version: 1,
    });
    expect(event.organizerId).toBe("creator-1");
  });
});
