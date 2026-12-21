import { apiFetch } from "@/lib/apiClient";
import type { CircleEventSummary, EventActivity, EventHistoryEntry, EventRsvp } from "@/backend/types/circleEvents";
import { isEventMockMode, isFriendCircleEventPreview, mockActivitiesFor, mockAttendance, mockEvent, mockEvents } from "@/lib/eventMocks";

/** Browser-safe Event facade. All calls stay inside the authenticated API boundary. */
export const circleEventsService = {
  async list(circleId: string, lifecycle = "all") {
    if (isEventMockMode()) {
      const events = isFriendCircleEventPreview()
        ? mockEvents.filter((event) => event.id === "mock-complete-showcase")
        : mockEvents;
      return events.filter((event) => event.circleId === circleId || circleId !== "mock-circle").filter((event) => lifecycle === "all" || event.lifecycle === lifecycle);
    }
    const result = await apiFetch<{ data: { events: CircleEventSummary[] } }>(`/api/events?lifecycle=${encodeURIComponent(lifecycle)}`, { headers: { "x-circle-id": circleId } });
    return result.data.events;
  },
  async get(eventId: string, chapter?: string, circleId?: string) {
    if (isEventMockMode()) { const event = mockEvent(eventId) || mockEvents[0]; return { event, activities: mockActivitiesFor(event.id, chapter), attendance: mockAttendance, history: [] as EventHistoryEntry[] };
    }
    const query = chapter ? `?chapter=${encodeURIComponent(chapter)}` : "";
    const result = await apiFetch<{ data: { event: CircleEventSummary; activities: EventActivity[]; attendance: unknown[]; history: EventHistoryEntry[] } }>(`/api/events/${eventId}${query}`, { headers: circleId ? { "x-circle-id": circleId } : undefined });
    return result.data;
  },
  async create(input: { circleId: string; name: string; description?: string; startsAt: string; endsAt?: string | null; timezone?: string; eventType?: string; coverAssetId?: string | null; location?: string | null; }) {
    if (isEventMockMode()) { const event: CircleEventSummary = { id: `mock-created-${Date.now()}`, circleId: input.circleId, creatorId: "mock-organiser", organizerId: "mock-organiser", name: input.name, description: input.description || "", eventType: (input.eventType as CircleEventSummary["eventType"]) || "other", coverAssetId: input.coverAssetId || "mock-cover-party", location: input.location || null, lifecycle: "scheduled", chapter: "before", confirmation: "not_due", schedule: { startsAt: input.startsAt, endsAt: input.endsAt || null, timezone: input.timezone || "UTC" }, scheduleRevision: 1, version: 1, confirmedAt: null, completedAt: null, cancelledAt: null }; mockEvents.unshift(event); return event; }
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      // Bound the entire operation, including session lookup and legacy detail hydration.
      return await Promise.race([
        (async () => {
          const result = await apiFetch<{ data: { event: CircleEventSummary } }>("/api/events", { method: "POST", headers: { "x-circle-id": input.circleId }, body: JSON.stringify(input), signal: controller.signal });
          const created = result.data.event;
          if (created.schedule) return created;
          const detail = await apiFetch<{ data: { event: CircleEventSummary } }>(`/api/events/${created.id}`, { headers: { "x-circle-id": input.circleId }, signal: controller.signal });
          return detail.data.event;
        })(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(() => {
            reject(new Error("Event creation timed out. Check Events before trying again; your Event may have been saved."));
            controller.abort();
          }, 30_000);
        }),
      ]);
    } finally {
      clearTimeout(timeout);
    }
  },
  async transition(eventId: string, action: string, input: { expectedVersion?: number; startsAt?: string | null; endsAt?: string | null; reason?: string; newOrganizer?: string } = {}, circleId?: string) {
    if (isEventMockMode()) { const event = mockEvent(eventId) || mockEvents[0]; if (action === "complete") { event.lifecycle = "completed"; event.chapter = "after"; event.completedAt = new Date().toISOString(); } else if (action === "cancel") event.lifecycle = "cancelled"; else if (action === "postpone") { event.lifecycle = "postponed"; event.chapter = "before"; event.schedule = { ...event.schedule, startsAt: input.startsAt || null, endsAt: input.endsAt || null }; event.scheduleRevision += 1; event.confirmation = "not_due"; } else if (action === "confirm") { event.confirmation = "confirmed"; event.confirmedAt = new Date().toISOString(); } else if (action === "transfer" && input.newOrganizer) { event.organizerId = input.newOrganizer; } return event; }
    const result = await apiFetch<{ data: { event: CircleEventSummary } }>(`/api/events/${eventId}`, { method: "PATCH", headers: circleId ? { "x-circle-id": circleId } : undefined, body: JSON.stringify({ action, ...input }) });
    const updated = result.data.event;
    return updated.schedule ? updated : (await this.get(eventId)).event;
  },
  async updateDetails(eventId: string, input: { name: string; description?: string; location?: string | null; coverAssetId?: string | null }, circleId?: string) {
    if (isEventMockMode()) { const event = mockEvent(eventId) || mockEvents[0]; Object.assign(event, { name: input.name, description: input.description || "", location: input.location || null, coverAssetId: input.coverAssetId || event.coverAssetId }); return event; }
    const result = await apiFetch<{ data: { event: CircleEventSummary } }>(`/api/events/${eventId}`, { method: "PATCH", headers: circleId ? { "x-circle-id": circleId } : undefined, body: JSON.stringify({ action: "details", ...input }) });
    return result.data.event;
  },
  async rsvp(eventId: string, response: EventRsvp, scheduleRevision: number, circleId?: string) {
    if (isEventMockMode()) return { eventId, response, scheduleRevision };
    const result = await apiFetch<{ data: { attendance: unknown } }>(`/api/events/${eventId}`, { method: "PUT", headers: circleId ? { "x-circle-id": circleId } : undefined, body: JSON.stringify({ response, scheduleRevision }) });
    return result.data.attendance;
  },
  async readiness(eventId: string, readiness: "ready" | "on_my_way", scheduleRevision: number, assetId?: string | null, circleId?: string) {
    if (isEventMockMode()) return { eventId, readiness, scheduleRevision, assetId: assetId || null };
    const result = await apiFetch<{ data: { readiness: unknown } }>(`/api/events/${eventId}`, { method: "PATCH", headers: circleId ? { "x-circle-id": circleId } : undefined, body: JSON.stringify({ action: "readiness", readiness, scheduleRevision, assetId }) });
    return result.data.readiness;
  },
  async request(eventId: string, category: string, reason?: string, circleId?: string) {
    if (isEventMockMode()) return { id: `mock-request-${Date.now()}`, eventId, category, reason: reason || "", status: "open" };
    const result = await apiFetch<{ data: { request: unknown } }>(`/api/events/${eventId}`, { method: "POST", headers: circleId ? { "x-circle-id": circleId } : undefined, body: JSON.stringify({ category, reason }) });
    return result.data.request;
  },
  async createActivity(eventId: string, activityKind: string, sourceKind: string, sourceId?: string | null, metadata?: Record<string, unknown>, circleId?: string) {
    if (isEventMockMode()) return { id: `mock-activity-${Date.now()}`, eventId, activityKind, sourceKind, sourceId: sourceId || null, metadata: metadata || {} };
    const result = await apiFetch<{ data: { activity: unknown } }>(`/api/events/${eventId}`, { method: "POST", headers: circleId ? { "x-circle-id": circleId } : undefined, body: JSON.stringify({ activityKind, sourceKind, sourceId, metadata }) });
    return result.data.activity;
  },
};
