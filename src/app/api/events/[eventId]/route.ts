import { NextResponse } from "next/server";
import { withSecurity } from "@/app/api/_lib/withSecurity";
import { LIMITS } from "@/app/api/_lib/rateLimit";
import { circleEventsServerService } from "@/middleware/services/circle-events.server.service";

function idOf(req: Request) { const parts = new URL(req.url).pathname.split("/").filter(Boolean); return parts[parts.length - 1] || ""; }

export const GET = withSecurity({ rateLimit: LIMITS.POST_FETCH, skipCsrf: true }, async (req, _ctx) => {
  const eventId = idOf(req);
  const event = await circleEventsServerService.get(eventId);
  const url = new URL(req.url);
  return { event, activities: await circleEventsServerService.activities(eventId, url.searchParams.get("chapter") || event.chapter, Number(url.searchParams.get("limit") || 50)), attendance: await circleEventsServerService.attendance(eventId), history: await circleEventsServerService.history(eventId) };
});

export const PATCH = withSecurity({ rateLimit: LIMITS.PROFILE_EDIT }, async (req, _ctx) => {
  const eventId = idOf(req);
  const body = await req.json().catch(() => ({}));
  const action = typeof body.action === "string" ? body.action : "";
  if (action === "readiness") {
    if (!["ready", "on_my_way"].includes(body.readiness) || !Number.isInteger(body.scheduleRevision)) return NextResponse.json({ error: "invalid_readiness" }, { status: 400 });
    return { readiness: await circleEventsServerService.readiness(eventId, body.readiness, body.scheduleRevision, typeof body.assetId === "string" ? body.assetId : null) };
  }
  if (action === "details") {
    if (typeof body.name !== "string" || !body.name.trim()) return NextResponse.json({ error: "invalid_details" }, { status: 400 });
    return { event: await circleEventsServerService.updateDetails(eventId, { name: body.name, description: typeof body.description === "string" ? body.description : "", location: typeof body.location === "string" ? body.location : null, coverAssetId: typeof body.coverAssetId === "string" ? body.coverAssetId : null }) };
  }
  if (!["confirm", "reschedule", "postpone", "cancel", "complete", "transfer"].includes(action)) return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  return { event: await circleEventsServerService.transition(eventId, action, { expectedVersion: Number.isInteger(body.expectedVersion) ? body.expectedVersion : undefined, startsAt: typeof body.startsAt === "string" ? body.startsAt : action === "postpone" ? null : undefined, endsAt: typeof body.endsAt === "string" ? body.endsAt : null, reason: typeof body.reason === "string" ? body.reason.slice(0, 500) : undefined, newOrganizer: typeof body.newOrganizer === "string" ? body.newOrganizer : undefined }) };
});

export const POST = withSecurity({ rateLimit: LIMITS.COMMENT }, async (req, _ctx) => {
  const eventId = idOf(req);
  const body = await req.json().catch(() => ({}));
  if (typeof body.activityKind === "string") {
    if (!["moment", "voice", "update", "dare", "truth", "prediction", "rumour", "deal", "promise"].includes(body.activityKind) || typeof body.sourceKind !== "string") return NextResponse.json({ error: "invalid_activity" }, { status: 400 });
    return { activity: await circleEventsServerService.createActivity(eventId, body.activityKind, body.sourceKind, typeof body.sourceId === "string" ? body.sourceId : null, typeof body.metadata === "object" && body.metadata ? body.metadata : {}) };
  }
  if (!["organizer_unavailable", "schedule_concern", "safety_concern", "other"].includes(body.category)) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  return { request: await circleEventsServerService.request(eventId, body.category, typeof body.reason === "string" ? body.reason : undefined) };
});

export const PUT = withSecurity({ rateLimit: LIMITS.COMMENT }, async (req, _ctx) => {
  const eventId = idOf(req);
  const body = await req.json().catch(() => ({}));
  if (!["going", "maybe", "not_going", "no_response"].includes(body.response)) return NextResponse.json({ error: "invalid_rsvp" }, { status: 400 });
  return { attendance: await circleEventsServerService.rsvp(eventId, body.response, Number(body.scheduleRevision)) };
});
