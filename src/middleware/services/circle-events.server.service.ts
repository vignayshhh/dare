import { CircleEventRepository } from "@/backend/repositories/CircleEventRepository";
import type { EventRsvp } from "@/backend/types/circleEvents";

const repository = new CircleEventRepository();
export const circleEventsServerService = {
  list: (circleId: string, lifecycle?: string) => repository.list(circleId, lifecycle),
  get: (eventId: string) => repository.get(eventId),
  create: (input: Parameters<CircleEventRepository["create"]>[0]) => repository.create(input),
  transition: (eventId: string, action: string, input?: Parameters<CircleEventRepository["transition"]>[2]) => repository.transition(eventId, action, input),
  updateDetails: (eventId: string, input: Parameters<CircleEventRepository["updateDetails"]>[1]) => repository.updateDetails(eventId, input),
  rsvp: (eventId: string, response: EventRsvp, revision: number) => repository.rsvp(eventId, response, revision),
  readiness: (eventId: string, readiness: "ready" | "on_my_way", revision: number, assetId?: string | null) => repository.readiness(eventId, readiness, revision, assetId),
  request: (eventId: string, category: string, reason?: string) => repository.request(eventId, category, reason),
  createActivity: (eventId: string, activityKind: string, sourceKind: string, sourceId?: string | null, metadata?: Record<string, unknown>) => repository.createActivity(eventId, activityKind, sourceKind, sourceId, metadata),
  attendance: (eventId: string) => repository.attendance(eventId),
  activities: (eventId: string, chapter?: string, limit?: number) => repository.activities(eventId, chapter, limit),
  history: (eventId: string) => repository.history(eventId),
};
