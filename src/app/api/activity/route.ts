import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "../_lib/withSecurity";
import { LIMITS } from "../_lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActivityPlayItem, ActivitySocialItem } from "@/types/activity";

const GLOBAL_ALERT_TYPES = ["FRIEND_REQUEST", "FRIEND_ACCEPTED", "FRIENDSHIP_ESTABLISHED"] as const;
const PLAY_KINDS = new Set(["prediction", "deal", "promise"]);
const boundedLimit = (raw: string | null) => Math.max(1, Math.min(50, Number.parseInt(raw || "20", 10) || 20));
const iso = (value: unknown) => typeof value === "string" ? value : new Date(0).toISOString();
const text = (value: unknown, fallback: string) => typeof value === "string" && value.trim() ? value.trim() : fallback;

function dareItem(row: any, uid: string): ActivityPlayItem {
  const received = row.receiver_id === uid;
  const state = String(row.status || "PENDING");
  const status = received
    ? state === "PENDING" ? "needs_you" : state === "ACCEPTED" ? "in_progress" : "earlier"
    : state === "SUBMITTED" ? "attention" : ["PENDING", "ACCEPTED"].includes(state) ? "ongoing" : "earlier";
  return { key: `dare:${row.id}`, kind: "dare", interactionId: row.id, direction: received ? "received" : "sent", status,
    title: text(row.title, "A dare"), detail: text(row.body, ""), actorId: received ? row.creator_id : row.receiver_id,
    updatedAt: iso(row.updated_at || row.created_at), unread: false,
    actionLabel: status === "needs_you" ? "Respond" : status === "in_progress" ? "Add proof" : undefined };
}
function truthItem(row: any, uid: string): ActivityPlayItem {
  const received = row.receiver_id === uid;
  const open = String(row.status || "OPEN") === "OPEN";
  return { key: `truth:${row.id}`, kind: "truth", interactionId: row.id, direction: received ? "received" : "sent",
    status: open ? (received ? "needs_you" : "ongoing") : "earlier", title: text(row.question, "A truth"),
    detail: received ? undefined : text(row.answer, "Waiting for an answer"), actorId: received ? row.creator_id : row.receiver_id,
    updatedAt: iso(row.updated_at || row.created_at), unread: false, actionLabel: open && received ? "Answer" : undefined };
}
function dramaItem(row: any, uid: string): ActivityPlayItem | null {
  const kind = String(row.kind || ""); if (!PLAY_KINDS.has(kind)) return null;
  const payload = (row.payload || {}) as Record<string, unknown>;
  const subject = payload.subject as Record<string, unknown> | undefined;
  const targetId = kind === "prediction" ? subject?.id : payload.targetId;
  const received = targetId === uid && row.creator_id !== uid;
  const resolved = Boolean(row.resolution);
  const title = kind === "prediction" ? text(payload.text, "A prediction") : kind === "deal" ? text(payload.event, "A deal") : text(payload.promise, "A promise");
  return { key: `${kind}:${row.id}`, kind: kind as ActivityPlayItem["kind"], interactionId: row.id, direction: received ? "received" : "sent",
    status: resolved ? "earlier" : received ? "needs_you" : "ongoing", title, actorId: received ? row.creator_id : typeof targetId === "string" ? targetId : undefined,
    updatedAt: iso(row.updated_at || row.created_at), unread: false, actionLabel: !resolved && received ? "Respond" : undefined };
}

export const GET = withSecurity({ rateLimit: LIMITS.FEED_FETCH, skipCsrf: true, circleScope: "required", allowRedisFallback: true }, async (req, ctx) => {
  const url = new URL(req.url); const section = url.searchParams.get("section"); const limit = boundedLimit(url.searchParams.get("limit"));
  const db = getSupabaseAdminClient() as any;
  if (section === "social") {
    const { data, error } = await db.from("alerts").select("id,type,actor_id,payload,read_at,created_at,circle_id")
      .eq("recipient_id", ctx.uid)
      .or(`circle_id.eq.${ctx.circleId},and(circle_id.is.null,type.in.(${GLOBAL_ALERT_TYPES.join(",")}))`)
      .order("created_at", { ascending: false }).limit(limit);
    if (error) throw error;
    const items: ActivitySocialItem[] = (data || []).map((row: any) => ({ key: `alert:${row.id}`, id: row.id, type: row.type, actorId: row.actor_id || undefined,
      message: text(row.payload?.message, "Activity update"), createdAt: iso(row.created_at), unread: !row.read_at, metadata: row.payload?.metadata || row.payload || {} }));
    return { items, unreadCount: items.filter((item) => item.unread).length, hasMore: (data || []).length === limit };
  }
  if (section !== "play") return NextResponse.json({ error: "section must be social or play" }, { status: 400 });
  const [dares, truths, drama] = await Promise.all([
    db.from("dares").select("id,creator_id,receiver_id,title,body,status,created_at,updated_at").or(`creator_id.eq.${ctx.uid},receiver_id.eq.${ctx.uid}`).order("updated_at", { ascending: false }).limit(limit),
    db.from("truths").select("id,creator_id,receiver_id,question,answer,status,created_at,updated_at").or(`creator_id.eq.${ctx.uid},receiver_id.eq.${ctx.uid}`).order("updated_at", { ascending: false }).limit(limit),
    db.from("drama_posts").select("id,kind,creator_id,payload,resolution,created_at,updated_at").order("updated_at", { ascending: false }).limit(limit),
  ]);
  if (dares.error) throw dares.error; if (truths.error) throw truths.error; if (drama.error) throw drama.error;
  // The Circle RLS query is the audience boundary.  Play is deliberately
  // narrower: only the creator and an explicitly targeted participant get a
  // task row, so a general Circle card cannot create a phantom assignment.
  const relevantDrama = (drama.data || []).filter((row: any) => {
    if (row.creator_id === ctx.uid) return true;
    const payload = row.payload || {}; const subject = payload.subject || {};
    return subject.id === ctx.uid || payload.targetId === ctx.uid;
  });
  const raw = [...(dares.data || []).map((r: any) => dareItem(r, ctx.uid)), ...(truths.data || []).map((r: any) => truthItem(r, ctx.uid)), ...(relevantDrama).map((r: any) => dramaItem(r, ctx.uid)).filter(Boolean) as ActivityPlayItem[]]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, limit);
  const keys = raw.map((item) => item.key);
  const { data: reads, error: readsError } = keys.length ? await db.from("activity_item_reads").select("item_key").eq("user_id", ctx.uid).eq("circle_id", ctx.circleId).in("item_key", keys) : { data: [], error: null };
  if (readsError && !String(readsError.message || "").includes("activity_item_reads")) throw readsError;
  const readKeys = new Set((reads || []).map((row: any) => row.item_key));
  const items = raw.map((item) => ({ ...item, unread: !readKeys.has(item.key) }));
  return { items, unreadCount: items.filter((item) => item.unread).length, hasMore: raw.length === limit };
});

export const POST = withSecurity({ rateLimit: LIMITS.LIKE, circleScope: "required", allowRedisFallback: true }, async (req, ctx) => {
  const body = await req.json().catch(() => ({})) as { section?: unknown; keys?: unknown };
  const section = body.section === "social" || body.section === "play" ? body.section : null;
  if (!section) return NextResponse.json({ error: "bad_section" }, { status: 400 });
  const db = getSupabaseAdminClient() as any;
  if (section === "social") {
    const requested = Array.isArray(body.keys) ? body.keys.map((key) => typeof key === "string" && key.startsWith("alert:") ? key.slice(6) : "").filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 50) : [];
    let query = db.from("alerts").update({ read_at: new Date().toISOString() }).eq("recipient_id", ctx.uid).is("read_at", null)
      .or(`circle_id.eq.${ctx.circleId},and(circle_id.is.null,type.in.(${GLOBAL_ALERT_TYPES.join(",")}))`);
    if (requested.length) query = query.in("id", requested);
    const { error } = await query;
    if (error) throw error; return { marked: "social" };
  }
  const keys = Array.isArray(body.keys) ? body.keys.filter((key): key is string => typeof key === "string" && /^[a-z]+:[0-9a-f-]{36}$/i.test(key)).slice(0, 50) : [];
  if (!keys.length) return { marked: 0 };
  const rows = keys.map((item_key) => ({ user_id: ctx.uid, circle_id: ctx.circleId, item_key, read_at: new Date().toISOString() }));
  const { error } = await db.from("activity_item_reads").upsert(rows, { onConflict: "user_id,circle_id,item_key" });
  if (error) throw error; return { marked: keys.length };
});
