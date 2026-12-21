describe("Event mock mode", () => {
  beforeEach(() => { process.env.NEXT_PUBLIC_DARE_EVENTS_MOCK = "true"; jest.resetModules(); });
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_DARE_EVENTS_MOCK;
    window.sessionStorage.removeItem("dare-events-friend-preview");
  });

  it("exposes upcoming, live and completed journeys without the API", async () => {
    window.history.replaceState({}, "", "/events-preview");
    const { circleEventsService } = await import("@/middleware/services/circle-events.service");
    const events = await circleEventsService.list("any-circle");
    expect(events.map((event) => event.chapter)).toEqual(expect.arrayContaining(["before", "during", "after"]));
    const completed = events.find((event) => event.chapter === "after");
    const detail = await circleEventsService.get(completed!.id, "after");
    expect(detail.activities.length).toBeGreaterThan(0);
    expect(detail.attendance.length).toBeGreaterThan(0);
    const attendance = detail.attendance as Array<{ response: string; user_id?: string }>;
    expect(attendance.map((row) => row.response)).toEqual(expect.arrayContaining(["going", "maybe", "not_going", "no_response"]));
    expect(attendance.every((row) => row.user_id)).toBe(true);
  });

  it("supports recovery requests, detail edits and organizer transfer in preview mode", async () => {
    window.history.replaceState({}, "", "/events-preview");
    const { circleEventsService } = await import("@/middleware/services/circle-events.service");
    const edited = await circleEventsService.updateDetails("mock-upcoming", { name: "Rooftop plan", location: "New rooftop", description: "Bring snacks." });
    expect(edited.name).toBe("Rooftop plan");
    const request = await circleEventsService.request("mock-upcoming", "organizer_unavailable", "Please recover this Event.", "mock-circle");
    expect(request).toEqual(expect.objectContaining({ eventId: "mock-upcoming", category: "organizer_unavailable", status: "open" }));
    const transferred = await circleEventsService.transition("mock-upcoming", "transfer", { expectedVersion: edited.version, newOrganizer: "mock-meera" }, "mock-circle");
    expect(transferred.organizerId).toBe("mock-meera");
  });

  it("completes mock Event creation without storage upload", async () => {
    window.history.replaceState({}, "", "/events-preview");
    const { circleEventsService } = await import("@/middleware/services/circle-events.service");
    const created = await circleEventsService.create({ circleId: "mock-circle", name: "Test Event", startsAt: new Date(Date.now() + 86400000).toISOString(), coverAssetId: "mock-cover-party" });
    expect(created.name).toBe("Test Event");
    expect(created.coverAssetId).toBe("mock-cover-party");
  });

  it("exposes one fully populated completed Event from Friends Circle", async () => {
    window.history.replaceState({}, "", "/");
    window.sessionStorage.setItem("dare-events-friend-preview", "true");
    const { circleEventsService } = await import("@/middleware/services/circle-events.service");
    const events = await circleEventsService.list("real-circle");
    expect(events.map((event) => event.id)).toEqual(["mock-complete-showcase"]);

    const detail = await circleEventsService.get("mock-complete-showcase");
    const chapters = new Set(detail.activities.map((activity) => activity.chapter));
    const kinds = new Set(detail.activities.map((activity) => activity.activityKind));
    expect(chapters).toEqual(new Set(["before", "during", "after"]));
    expect(["moment", "voice", "dare", "truth", "prediction", "rumour", "deal", "promise"].every((kind) => kinds.has(kind))).toBe(true);
    expect(detail.activities.every((activity) => typeof activity.metadata.mediaUrl === "string")).toBe(true);
  });
});
