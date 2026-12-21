import "server-only";
import { NextResponse } from "next/server";
import { getPrivilegedSupabaseClient } from "@/lib/supabase/admin";

function authorized(req: Request) {
  const secret = process.env.MAINTENANCE_CRON_SECRET || process.env.EVENTS_CRON_SECRET || process.env.CRON_SECRET;
  if (!secret && process.env.NODE_ENV !== "production") return true;
  return Boolean(secret) && (req.headers.get("x-cron-secret") === secret || req.headers.get("authorization") === `Bearer ${secret}`);
}

async function handler(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data, error } = await (getPrivilegedSupabaseClient() as any).rpc("process_circle_event_confirmation_reminders", { p_now: new Date().toISOString() });
  if (error) return NextResponse.json({ error: "confirmation_reminders_failed" }, { status: 500 });
  return NextResponse.json({ ok: true, eventsProcessed: Number(data || 0) });
}
export const POST = handler;
export const GET = handler;
