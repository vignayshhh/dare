import "server-only";
import { NextResponse } from "next/server";
import { getPrivilegedSupabaseClient } from "@/lib/supabase/admin";

function authorized(request: Request) {
  const secret = process.env.MAINTENANCE_CRON_SECRET || process.env.FEED_FANOUT_CRON_SECRET;
  if (!secret && process.env.NODE_ENV !== "production") return true;
  return Boolean(secret) && (
    request.headers.get("x-cron-secret") === secret ||
    request.headers.get("authorization") === `Bearer ${secret}`
  );
}

/** Closes due Truth-voting and Custom-card windows in bounded batches. */
export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data, error } = await (getPrivilegedSupabaseClient() as any)
    .rpc("finalize_play_lifecycles", { p_limit: 500 });
  if (error) return NextResponse.json({ error: "lifecycle_finalize_failed" }, { status: 500 });
  return NextResponse.json({ ok: true, ...(data || {}) });
}
