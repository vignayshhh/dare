import type { EventActivity } from "@/backend/types/circleEvents";

export const EVENT_RESULT_KINDS = ["dare", "truth", "prediction", "rumour", "deal", "promise"] as const;
export type EventResultKind = (typeof EVENT_RESULT_KINDS)[number];
export type EventResultSummary = { kind: EventResultKind; resolved: number; unresolved: number };

export function isEventResultResolved(activity: EventActivity): boolean {
  const metadata = activity.metadata || {};
  if (metadata.resolved === false) return false;
  return metadata.resolved === true || metadata.outcome != null ||
    [metadata.status, metadata.result].some(value =>
      typeof value === "string" && ["resolved", "completed", "fulfilled", "settled", "answered"].includes(value));
}

export type EventRecapMoment = {
  id: string;
  sourceId?: string | null;
  chapter: "before" | "during" | "after";
  occurredAt: string;
  mediaUrl: string;
  mediaType?: "image" | "video" | "audio";
  title?: string;
};

export function summarizeEventResults(activities: ReadonlyArray<EventActivity>): EventResultSummary[] {
  const map = new Map<EventResultKind, EventResultSummary>();
  for (const activity of activities) {
    if (!(EVENT_RESULT_KINDS as readonly string[]).includes(activity.activityKind)) continue;
    const kind = activity.activityKind as EventResultKind;
    const current = map.get(kind) || { kind, resolved: 0, unresolved: 0 };
    const metadata = activity.metadata || {};
    // Chapter membership describes when the interaction was captured, not
    // whether its participants settled the outcome. An unresolved thread can
    // remain visible in After and must continue to count as open.
    const resolved = isEventResultResolved(activity);
    if (resolved) current.resolved += 1;
    else current.unresolved += 1;
    map.set(kind, current);
  }
  return [...map.values()];
}

export function countEventMoments<T extends { mediaUrl?: string }>(memories: ReadonlyArray<T>) {
  return memories.filter((memory) => Boolean(memory.mediaUrl)).length;
}

/**
 * Merge persisted Circle Memories with projected Event media and retain the
 * chapter recorded on the Event activity. Persisted memories without a
 * projection are treated as After items because they are part of the saved
 * memory book and should remain visible in the completed Event.
 */
export function buildEventRecapMoments<T extends { id: string; sourceId?: string; mediaUrl?: string; mediaType?: "image" | "video" | "audio"; title?: string; createdAt: string }>(
  memories: ReadonlyArray<T>,
  activities: ReadonlyArray<EventActivity>,
): EventRecapMoment[] {
  const bySource = new Map<string, EventActivity>();
  for (const activity of activities) {
    if (activity.sourceId) bySource.set(activity.sourceId, activity);
  }
  const persisted = memories.flatMap((memory) => {
    if (!memory.mediaUrl) return [];
    const activity = bySource.get(memory.sourceId || memory.id);
    return [{
      id: memory.id,
      sourceId: memory.sourceId || memory.id,
      chapter: activity?.chapter || "after",
      occurredAt: memory.createdAt,
      mediaUrl: memory.mediaUrl,
      mediaType: memory.mediaType,
      title: memory.title,
    } satisfies EventRecapMoment];
  });
  const projected = activities.flatMap((activity) => {
    const metadata = activity.metadata || {};
    if (typeof metadata.mediaUrl !== "string" || persisted.some((item) => item.sourceId === activity.sourceId || item.id === activity.id)) return [];
    return [{
      id: activity.id,
      sourceId: activity.sourceId || activity.id,
      chapter: activity.chapter,
      occurredAt: activity.occurredAt,
      mediaUrl: metadata.mediaUrl,
      mediaType: metadata.mediaType === "video" || metadata.mediaType === "audio" ? metadata.mediaType : "image",
      title: typeof metadata.caption === "string" ? metadata.caption : activity.activityKind,
    } satisfies EventRecapMoment];
  });
  return [...persisted, ...projected].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}
