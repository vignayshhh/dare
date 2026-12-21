import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "../../../_lib/withSecurity";
import { LIMITS } from "../../../_lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function truthId(req: Request): string {
  return new URL(req.url).pathname.split("/").slice(-2)[0] || "";
}

/** Creator-only early close. There is deliberately no reopen or extension action. */
export const POST = withSecurity({ rateLimit: LIMITS.LIKE }, async (req, ctx) => {
  const id = truthId(req);
  if (!id) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const db = getSupabaseAdminClient() as any;
  const { data: truth, error } = await db
    .from("truths")
    .select("id,creator_id,answer,voting_closed_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!truth) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (truth.creator_id !== ctx.uid) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!truth.answer) return NextResponse.json({ error: "not_published" }, { status: 409 });
  if (truth.voting_closed_at) return NextResponse.json({ ok: true, closedAt: truth.voting_closed_at });

  const closedAt = new Date().toISOString();
  const { error: updateError } = await db
    .from("truths")
    .update({ voting_closed_at: closedAt })
    .eq("id", id)
    .eq("creator_id", ctx.uid)
    .is("voting_closed_at", null);
  if (updateError) throw updateError;
  return NextResponse.json({ ok: true, closedAt });
});
