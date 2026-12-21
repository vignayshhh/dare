export type EventLifecycle = "scheduled" | "live" | "postponed" | "completed" | "cancelled";
export type EventChapter = "before" | "during" | "after";
export type EventConfirmation = "not_due" | "awaiting" | "confirmed";
export type EventRsvp = "going" | "maybe" | "not_going" | "no_response";
export type EventType = "birthday" | "hangout" | "trip" | "party" | "other";

export interface CircleEventSchedule { startsAt: string | null; endsAt: string | null; timezone: string; }
export interface CircleEventSummary {
  id: string; circleId: string; creatorId: string; organizerId: string; name: string;
  description: string; eventType: EventType; coverAssetId: string | null; location: string | null;
  lifecycle: EventLifecycle; chapter: EventChapter; confirmation: EventConfirmation;
  schedule: CircleEventSchedule; scheduleRevision: number; version: number;
  confirmedAt: string | null; completedAt: string | null; cancelledAt: string | null;
}
export interface EventAttendance { user_id?: string; response: EventRsvp; respondedAt: string | null; acknowledgedScheduleRevision: number; readiness: "ready" | "on_my_way" | null; }
export interface EventActivity { id: string; eventId: string; sourceKind: string; sourceId: string | null; activityKind: string; actorId: string | null; chapter: EventChapter; scheduleRevision: number; occurredAt: string; metadata: Record<string, unknown>; }
export interface EventHistoryEntry { id: string; eventId: string; action: string; actorId: string | null; scheduleRevision: number; previousValue: Record<string, unknown> | null; nextValue: Record<string, unknown> | null; reason: string | null; createdAt: string; }

export function mapCircleEvent(row: any): CircleEventSummary {
  const now = Date.now(), starts = row.starts_at ? Date.parse(row.starts_at) : null;
  const storedLifecycle = (row.lifecycle || (row.completed_at ? "completed" : "scheduled")) as EventLifecycle;
  const lifecycle: EventLifecycle = storedLifecycle === "scheduled" && starts !== null && starts <= now ? "live" : storedLifecycle;
  const chapter: EventChapter = lifecycle === "completed" ? "after" : lifecycle === "live" ? "during" : "before";
  const confirmation: EventConfirmation = lifecycle === "cancelled" || lifecycle === "postponed" ? "not_due" : row.confirmed_at && row.confirmed_schedule_revision === row.schedule_revision ? "confirmed" : starts !== null && starts - now <= 86400000 ? "awaiting" : "not_due";
  return { id: row.id, circleId: row.circle_id, creatorId: row.creator_id, organizerId: row.organizer_id || row.creator_id, name: row.name, description: row.description || "", eventType: row.event_type || "other", coverAssetId: row.cover_asset_id || null, location: row.location_text || null, lifecycle, chapter, confirmation, schedule: { startsAt: row.starts_at, endsAt: row.ends_at, timezone: row.timezone || "UTC" }, scheduleRevision: Number(row.schedule_revision || 1), version: Number(row.version || 1), confirmedAt: row.confirmed_at || null, completedAt: row.completed_at || null, cancelledAt: row.cancelled_at || null };
}
