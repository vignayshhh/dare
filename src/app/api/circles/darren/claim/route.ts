import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "@/app/api/_lib/withSecurity";
import { LIMITS } from "@/app/api/_lib/rateLimit";
import { getPrivilegedSupabaseClient, getSupabaseAdminClient } from "@/lib/supabase/admin";
import { processMessage, type IntelligenceMessage } from "@/services/intelligence";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const POST = withSecurity(
  { rateLimit: LIMITS.POST_CREATE, circleScope: "required" },
  async (req, ctx) => {
    const input = await req.json().catch(() => ({})) as Record<string, unknown>;
    const messageId = typeof input.messageId === "string" ? input.messageId : "";
    const subjectId = typeof input.subjectId === "string" ? input.subjectId : "";
    if (!uuid.test(messageId) || !uuid.test(subjectId) || !ctx.circleId) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const db = getSupabaseAdminClient();
    const { data: circle, error: circleError } = await db.from("circles")
      .select("id,darren_enabled").eq("id", ctx.circleId).single();
    if (circleError || circle?.darren_enabled !== true) {
      return NextResponse.json({ error: "darren_disabled" }, { status: 403 });
    }
    const { data: source, error: sourceError } = await db.from("circle_chat_messages")
      .select("id,seq,circle_id,author_id,author_name,body,created_at,reply_to_id,interaction_kind")
      .eq("id", messageId).eq("circle_id", ctx.circleId).single();
    if (sourceError || !source || source.interaction_kind || Date.now() - Date.parse(source.created_at) > 86_400_000) {
      return NextResponse.json({ error: "message_unavailable" }, { status: 404 });
    }
    const { data: preferences, error: preferenceError } = await db.from("darren_preferences")
      .select("analyze_messages,muted_categories").eq("user_id", source.author_id).maybeSingle();
    if (preferenceError) throw preferenceError;
    if (preferences?.analyze_messages !== true) {
      return NextResponse.json({ error: "author_opted_out" }, { status: 403 });
    }
    const [{ data: recent, error: recentError }, { data: members, error: membersError }, { data: privacy, error: privacyError }] = await Promise.all([
      db.from("circle_chat_messages")
        .select("id,circle_id,author_id,author_name,body,created_at,reply_to_id")
        .eq("circle_id", ctx.circleId).lt("seq", source.seq).order("seq", { ascending: false }).limit(12),
      db.from("circle_members")
        .select("user_id,profiles!circle_members_user_id_fkey(display_name,username)")
        .eq("circle_id", ctx.circleId),
      db.rpc("darren_member_privacy", { p_circle: ctx.circleId }),
    ]);
    if (recentError) throw recentError;
    if (membersError) throw membersError;
    if (privacyError) throw privacyError;
    const consentingAuthors = new Set((privacy ?? []).filter((row: any) => row.analyze_messages).map((row: any) => row.user_id));
    const memberList = (members ?? []).map((member: any) => ({
      id: member.user_id,
      name: member.profiles?.display_name || member.profiles?.username || "Circle member",
    }));
    if (!memberList.some(member => member.id === subjectId)) {
      return NextResponse.json({ error: "subject_not_in_circle" }, { status: 400 });
    }
    const mapMessage = (row: any): IntelligenceMessage => ({
      id: row.id, circleId: row.circle_id, authorId: row.author_id,
      authorName: row.author_name, body: row.body, createdAt: row.created_at, replyToId: row.reply_to_id,
    });
    const suggestion = processMessage(mapMessage(source), {
      recentMessages: (recent ?? []).reverse().filter(row => consentingAuthors.has(row.author_id)).map(mapMessage), members: memberList,
    });
    if (!suggestion || suggestion.category === "verdict" || suggestion.category === "rumour" ||
      suggestion.category !== input.category ||
      (preferences.muted_categories ?? []).includes(suggestion.category) ||
      (["promise", "deal"].includes(suggestion.category) && !suggestion.subjectId) ||
      (suggestion.subjectId && suggestion.subjectId !== subjectId)) {
      return NextResponse.json({ error: "suggestion_not_valid" }, { status: 400 });
    }
    const { data: row, error } = await (getPrivilegedSupabaseClient() as any).rpc("claim_darren_suggestion", {
      p_circle: ctx.circleId, p_message: messageId, p_category: suggestion.category,
      p_title: suggestion.title, p_description: suggestion.description, p_subject: subjectId, p_actor: ctx.uid,
    });
    if (error) {
      if (error.code === "23505" || /already claimed/i.test(error.message)) {
        return NextResponse.json({ error: "already_claimed" }, { status: 409 });
      }
      throw error;
    }
    return NextResponse.json(row);
  },
);
