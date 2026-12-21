import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { mapCircleEvent, type CircleEventSummary, type EventActivity, type EventHistoryEntry, type EventRsvp } from "@/backend/types/circleEvents";
import { refreshStoredMediaUrl } from "@/app/api/_lib/storedMediaUrl";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class CircleEventRepository {
  private db() { return getSupabaseAdminClient() as any; }
  private async hydrateCover(event: CircleEventSummary): Promise<CircleEventSummary> {
    const value = event.coverAssetId;
    if (!value) return event;
    if (/^https?:\/\//i.test(value)) return { ...event, coverAssetId: await refreshStoredMediaUrl(value) };
    if (!UUID.test(value)) return event;
    const { data: asset } = await this.db().from("media_assets").select("bucket,object_path").eq("id", value).maybeSingle();
    if (!asset?.bucket || !asset?.object_path) return event;
    const { data: signed } = await this.db().storage.from(asset.bucket).createSignedUrl(asset.object_path, 60 * 60);
    return signed?.signedUrl ? { ...event, coverAssetId: signed.signedUrl } : event;
  }
  private async hydrateCovers(events: CircleEventSummary[]) {
    return Promise.all(events.map((event) => this.hydrateCover(event)));
  }
  async list(circleId: string, lifecycle?: string) {
    let q = this.db().from("circle_events").select("*").eq("circle_id", circleId).order("starts_at", { ascending: true, nullsFirst: false }).limit(100);
    if (lifecycle && lifecycle !== "all") q = q.eq("lifecycle", lifecycle);
    const { data, error } = await q; if (error) throw error; return this.hydrateCovers((data || []).map(mapCircleEvent));
  }
  async get(eventId: string): Promise<CircleEventSummary> {
    const { data, error } = await this.db().from("circle_events").select("*").eq("id", eventId).maybeSingle();
    if (error) throw error; if (!data) throw new Error("Event unavailable"); return this.hydrateCover(mapCircleEvent(data));
  }
  async create(input: { circleId: string; name: string; description?: string; startsAt: string; endsAt?: string | null; timezone?: string; eventType?: string; coverAssetId?: string | null; location?: string | null; }) {
    const { data, error } = await this.db().rpc("create_circle_event", { p_circle: input.circleId, p_name: input.name, p_description: input.description || "", p_starts_at: input.startsAt, p_ends_at: input.endsAt || null, p_timezone: input.timezone || "UTC", p_event_type: input.eventType || "other", p_cover_asset_id: input.coverAssetId || null, p_location: input.location || null });
    if (error) throw error;
    const eventId = data && typeof data === "object" && typeof data.id === "string" ? data.id : "";
    if (eventId && input.coverAssetId && UUID.test(input.coverAssetId)) {
      await this.db().rpc("attach_media_asset", { p_asset_id: input.coverAssetId, p_reference_type: "circle_event_cover", p_reference_id: eventId });
    }
    return eventId ? this.get(eventId) : data;
  }
  async transition(eventId: string, action: string, input: { expectedVersion?: number; startsAt?: string | null; endsAt?: string | null; reason?: string; newOrganizer?: string } = {}) {
    const { data, error } = await this.db().rpc("transition_circle_event", { p_event: eventId, p_action: action, p_expected_version: input.expectedVersion ?? null, p_starts_at: input.startsAt ?? null, p_ends_at: input.endsAt ?? null, p_reason: input.reason ?? null, p_new_organizer: input.newOrganizer ?? null });
    if (error) throw error; return data;
  }
  async updateDetails(eventId: string, input: { name: string; description?: string; location?: string | null; coverAssetId?: string | null }) {
    const { data, error } = await this.db().rpc("update_circle_event_details", { p_event: eventId, p_name: input.name, p_description: input.description || "", p_location: input.location || null, p_cover_asset_id: input.coverAssetId || null });
    if (error) throw error;
    if (input.coverAssetId && UUID.test(input.coverAssetId)) {
      await this.db().rpc("attach_media_asset", { p_asset_id: input.coverAssetId, p_reference_type: "circle_event_cover", p_reference_id: eventId });
    }
    return this.get(eventId);
  }
  async rsvp(eventId: string, response: EventRsvp, scheduleRevision: number) {
    const { data, error } = await this.db().rpc("update_circle_event_rsvp", { p_event: eventId, p_response: response, p_revision: scheduleRevision });
    if (error) throw error; return data;
  }
  async readiness(eventId: string, readiness: "ready" | "on_my_way", revision: number, assetId?: string | null) {
    const { data, error } = await this.db().rpc("update_circle_event_readiness", { p_event: eventId, p_readiness: readiness, p_revision: revision, p_asset_id: assetId || null });
    if (error) throw error; return data;
  }
  async request(eventId: string, category: string, reason?: string) {
    const { data, error } = await this.db().rpc("create_circle_event_request", { p_event: eventId, p_category: category, p_reason: reason || null });
    if (error) throw error; return data;
  }
  async createActivity(eventId: string, activityKind: string, sourceKind: string, sourceId?: string | null, metadata?: Record<string, unknown>) {
    const { data, error } = await this.db().rpc("create_circle_event_activity", { p_event: eventId, p_activity_kind: activityKind, p_source_kind: sourceKind, p_source_id: sourceId || null, p_metadata: metadata || {} });
    if (error) throw error; return data;
  }
  async attendance(eventId: string) {
    const { data, error } = await this.db().from("circle_event_attendees").select("event_id,user_id,response,responded_at,acknowledged_schedule_revision,readiness,readiness_updated_at").eq("event_id", eventId).order("response");
    if (error) throw error; return data || [];
  }
  async activities(eventId: string, chapter?: string, limit = 50) {
    let q = this.db().from("circle_event_activities").select("*").eq("event_id", eventId).order("occurred_at", { ascending: false }).order("id", { ascending: false }).limit(Math.min(Math.max(limit, 1), 100));
    if (chapter && chapter !== "all") q = q.eq("chapter", chapter);
    const { data, error } = await q; if (error) throw error;
    return (data || []).map((r: any): EventActivity => ({ id: r.id, eventId: r.event_id, sourceKind: r.source_kind, sourceId: r.source_id, activityKind: r.activity_kind, actorId: r.actor_id, chapter: r.chapter, scheduleRevision: r.schedule_revision, occurredAt: r.occurred_at, metadata: r.metadata || {} }));
  }
  async history(eventId: string): Promise<EventHistoryEntry[]> {
    const { data, error } = await this.db().from("circle_event_history").select("*").eq("event_id", eventId).order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map((row: any) => ({
      id: row.id,
      eventId: row.event_id,
      action: row.action,
      actorId: row.actor_id,
      scheduleRevision: Number(row.schedule_revision || 1),
      previousValue: row.previous_value || null,
      nextValue: row.next_value || null,
      reason: row.reason || null,
      createdAt: row.created_at,
    }));
  }
}
