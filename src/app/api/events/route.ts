import { NextResponse } from "next/server";
import { withSecurity } from "@/app/api/_lib/withSecurity";
import { LIMITS } from "@/app/api/_lib/rateLimit";
import { circleEventsServerService } from "@/middleware/services/circle-events.server.service";
import { validateEventSchedule } from "@/lib/eventCreation";

export const GET = withSecurity({ rateLimit: LIMITS.POST_FETCH, skipCsrf: true }, async (req, ctx) => {
  if (!ctx.circleId) return NextResponse.json({ error: "circle_required" }, { status: 400 });
  const url = new URL(req.url);
  return { events: await circleEventsServerService.list(ctx.circleId, url.searchParams.get("lifecycle") || "all") };
});

export const POST = withSecurity({ rateLimit: LIMITS.POST_CREATE }, async (req, ctx) => {
  if (!ctx.circleId) return NextResponse.json({ error: "circle_required" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120 || typeof body.startsAt !== "string") return NextResponse.json({ error: "invalid_event" }, { status: 400 });
  const scheduleError = validateEventSchedule(body.startsAt, typeof body.endsAt === "string" ? body.endsAt : null);
  if (scheduleError) return NextResponse.json({ error: scheduleError }, { status: 400 });
  return { event: await circleEventsServerService.create({ circleId: ctx.circleId, name, description: typeof body.description === "string" ? body.description.slice(0, 2000) : "", startsAt: body.startsAt, endsAt: typeof body.endsAt === "string" ? body.endsAt : null, timezone: typeof body.timezone === "string" ? body.timezone : "UTC", eventType: typeof body.eventType === "string" ? body.eventType : "other", coverAssetId: typeof body.coverAssetId === "string" ? body.coverAssetId : null, location: typeof body.location === "string" ? body.location.slice(0, 240) : null }) };
});
