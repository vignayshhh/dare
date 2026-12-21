/** Canonical Event activity projection helpers.
 *
 * Event pages should render references to the source records (posts, dares,
 * truths and drama interactions) instead of copying their content into an
 * Event-only store. These helpers keep the projection deterministic and make
 * it safe to merge realtime updates with paginated results.
 */
export type EventChapter = "before" | "during" | "after";
export type EventActivityKind =
  | "moment"
  | "voice"
  | "update"
  | "dare"
  | "truth"
  | "prediction"
  | "rumour"
  | "deal"
  | "promise"
  | "history";

export type EventActivitySource = {
  kind: string;
  id: string;
};

export interface EventActivity {
  id: string;
  eventId: string;
  kind: EventActivityKind;
  chapter: EventChapter;
  scheduleRevision: number;
  occurredAt: string;
  actor?: { id: string; name?: string; avatar?: string } | null;
  source: EventActivitySource;
  title?: string;
  body?: string;
  media?: { url: string; type: "image" | "video" | "audio"; thumbnail?: string };
  metadata?: Record<string, unknown>;
}

/** Stable ordering for cursor pages and realtime inserts. */
export function compareEventActivities(a: EventActivity, b: EventActivity): number {
  return new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime() || a.id.localeCompare(b.id);
}

/** Merge pages/realtime invalidations without duplicating source records. */
export function mergeEventActivities(...pages: ReadonlyArray<ReadonlyArray<EventActivity>>): EventActivity[] {
  const byId = new Map<string, EventActivity>();
  for (const page of pages) for (const item of page) {
    const previous = byId.get(item.id);
    byId.set(item.id, previous ? { ...previous, ...item, metadata: { ...previous.metadata, ...item.metadata } } : item);
  }
  return [...byId.values()].sort(compareEventActivities);
}

/** Map a source row into the small projection consumed by Event cards. */
export function toEventActivity(row: Record<string, any>): EventActivity {
  const kind = String(row.activity_kind ?? row.kind ?? "update").toLowerCase() as EventActivityKind;
  const sourceKind = String(row.source_kind ?? row.source_table ?? kind);
  return {
    id: String(row.id), eventId: String(row.event_id),
    kind: ["moment", "voice", "update", "dare", "truth", "prediction", "rumour", "deal", "promise", "history"].includes(kind) ? kind : "update",
    chapter: row.chapter === "during" || row.chapter === "after" ? row.chapter : "before",
    scheduleRevision: Number(row.schedule_revision ?? 1),
    occurredAt: String(row.occurred_at ?? row.created_at),
    actor: row.actor_id ? { id: String(row.actor_id), name: row.actor_name, avatar: row.actor_avatar } : null,
    source: { kind: sourceKind, id: String(row.source_id ?? row.id) },
    title: row.title ?? row.payload?.title,
    body: row.body ?? row.payload?.body ?? row.payload?.text,
    media: row.media_url ? { url: String(row.media_url), type: row.media_type === "video" || row.media_type === "audio" ? row.media_type : "image", thumbnail: row.thumbnail_url } : undefined,
    metadata: row.metadata ?? row.payload,
  };
}

export function activitiesForChapter(items: ReadonlyArray<EventActivity>, chapter: EventChapter): EventActivity[] {
  return items.filter((item) => item.chapter === chapter).sort(compareEventActivities);
}
