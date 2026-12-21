import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "@/app/api/_lib/withSecurity";
import { LIMITS } from "@/app/api/_lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PollChoice, PollSummary } from "@/types/poll";

function pollId(request: Request) {
  const match = new URL(request.url).pathname.match(/\/api\/polls\/([^/]+)/);
  return match?.[1] ?? "";
}

async function projection(id: string, actorId: string): Promise<PollSummary> {
  const { data, error } = await (getSupabaseAdminClient() as any).rpc(
    "hosted_poll_projection_for_actor",
    { p_poll_id: id, p_actor_id: actorId },
  );
  if (error) throw error;
  return data as PollSummary;
}

export const GET = withSecurity(
  { rateLimit: LIMITS.VERDICT_FETCH, skipCsrf: true, circleScope: "required" },
  async (request, context) => {
    const id = pollId(request);
    if (!id) return NextResponse.json({ error: "Poll unavailable" }, { status: 404 });
    return NextResponse.json({ ok: true, poll: await projection(id, context.uid) });
  },
);

export const POST = withSecurity(
  { rateLimit: LIMITS.LIKE, circleScope: "required" },
  async (request, context) => {
    const id = pollId(request);
    const body = await request.json().catch(() => ({})) as { choice?: unknown; undo?: unknown };
    const remove = body.undo === true;
    const choice = body.choice === "one" || body.choice === "two" ? body.choice as PollChoice : null;
    if (!id || (!remove && !choice)) {
      return NextResponse.json({ error: "Choose an answer" }, { status: 400 });
    }
    const { data, error } = await (getSupabaseAdminClient() as any).rpc(
      "hosted_poll_vote_for_actor",
      { p_poll_id: id, p_choice: choice, p_remove: remove, p_actor_id: context.uid },
    );
    if (error) throw error;
    return NextResponse.json({ ok: true, poll: data as PollSummary });
  },
);

export const PATCH = withSecurity(
  { rateLimit: LIMITS.LIKE, circleScope: "required" },
  async (request, context) => {
    const id = pollId(request);
    const body = await request.json().catch(() => ({})) as { close?: unknown };
    if (!id || body.close !== true) return NextResponse.json({ error: "Poll unavailable" }, { status: 400 });
    const { data, error } = await (getSupabaseAdminClient() as any).rpc("hosted_poll_close_for_actor", { p_poll_id: id, p_actor_id: context.uid });
    if (error) throw error;
    return NextResponse.json({ ok: true, poll: data as PollSummary });
  },
);
