import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "@/app/api/_lib/withSecurity";
import { LIMITS } from "@/app/api/_lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { publishChallengeFanout } from "@/app/api/_lib/socialMutations";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const POST = withSecurity(
  { rateLimit: LIMITS.POST_CREATE, circleScope: "required" },
  async (req, ctx) => {
    const input = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const id = typeof input.id === "string" ? input.id : "";
    const accept = input.accept;
    if (!uuid.test(id) || typeof accept !== "boolean" || !ctx.circleId) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const db = getSupabaseAdminClient();
    const { data: target, error: lookupError } = await db.from("darren_suggestions")
      .select("id").eq("id", id).eq("circle_id", ctx.circleId).maybeSingle();
    if (lookupError) throw lookupError;
    if (!target) return NextResponse.json({ error: "suggestion_unavailable" }, { status: 404 });
    const { data: row, error } = await db.rpc("respond_darren_suggestion", {
      p_id: id, p_accept: accept,
    });
    if (error) throw error;
    if (!row || row.circle_id !== ctx.circleId) {
      return NextResponse.json({ error: "suggestion_unavailable" }, { status: 404 });
    }
    if (row.status === "accepted" && row.category === "dare" && row.activity_id) {
      try {
        await publishChallengeFanout({
          kind: "dare", sourceId: row.activity_id, actorId: row.proposer_id,
          participantIds: [row.subject_id], createdAt: row.responded_at ?? undefined,
        });
      } catch (cause) {
        console.error("[darren] Dare feed cache invalidation failed", cause);
      }
    }
    return NextResponse.json(row);
  },
);
