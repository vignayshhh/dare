import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "@/app/api/_lib/withSecurity";
import { LIMITS } from "@/app/api/_lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PollSummary } from "@/types/poll";

type CreateBody = { hostKind?: unknown; hostId?: unknown; question?: unknown; choiceOne?: unknown; choiceTwo?: unknown; closesAt?: unknown; idempotencyKey?: unknown };
const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

export const POST = withSecurity(
  { rateLimit: LIMITS.LIKE, circleScope: "required" },
  async (request, context) => {
    const body = await request.json().catch(() => ({})) as CreateBody;
    const hostKind = body.hostKind === "story" || body.hostKind === "chat" ? body.hostKind : null;
    const hostId = text(body.hostId, 80); const question = text(body.question, 240);
    const one = text(body.choiceOne, 80); const two = text(body.choiceTwo, 80);
    const key = text(body.idempotencyKey, 64);
    const closesAt = typeof body.closesAt === "string" ? body.closesAt : null;
    if (!hostKind || !hostId || !question || !one || !two || one === two || !key) return NextResponse.json({ error: "Add a question, two different choices, and a retry key." }, { status: 400 });
    const { data, error } = await (getSupabaseAdminClient() as any).rpc("hosted_poll_create_for_actor", {
      p_host_kind: hostKind, p_host_id: hostId, p_circle: context.circleId, p_question: question,
      p_choice_one: one, p_choice_two: two, p_closes_at: closesAt, p_idempotency_key: key, p_actor_id: context.uid,
    });
    if (error) throw error;
    return NextResponse.json({ ok: true, poll: data as PollSummary });
  },
);
