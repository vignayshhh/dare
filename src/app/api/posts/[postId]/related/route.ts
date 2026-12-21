import "server-only";

import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { areUsersFriends } from "../../../_lib/socialMutations";
import { withSecurity } from "../../../_lib/withSecurity";
import { LIMITS } from "../../../_lib/rateLimit";

const postIdFrom = (req: Request) => new URL(req.url).pathname.split("/").filter(Boolean).at(-2) || "";

export const GET = withSecurity(
  { rateLimit: LIMITS.FEED_FETCH, skipCsrf: true, circleScope: "required" },
  async (req, ctx) => {
    const postId = postIdFrom(req);
    if (!/^[0-9a-f-]{36}$/i.test(postId)) {
      return NextResponse.json({ error: "bad_post_id" }, { status: 400 });
    }
    const db = getSupabaseAdminClient() as any;
    const { data: post, error: postError } = await db.from("posts")
      .select("id,author_id,visibility").eq("id", postId).maybeSingle();
    if (postError) throw postError;
    if (!post || (post.author_id !== ctx.uid &&
      (post.visibility === "PRIVATE" || !(await areUsersFriends(ctx.uid, post.author_id))))) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const source = { kind: "post", id: postId, circleId: ctx.circleId };
    const [dares, truths, drama] = await Promise.all([
      db.from("dares").select("id", { count: "exact", head: true }).contains("metadata", { source_ref: source }),
      db.from("truths").select("id", { count: "exact", head: true }).contains("source_ref", source),
      db.from("drama_posts").select("kind").contains("source_ref", source),
    ]);
    if (dares.error) throw dares.error;
    if (truths.error) throw truths.error;
    if (drama.error) throw drama.error;
    const kinds = (drama.data || []) as { kind: string }[];
    const countKind = (kind: string) => kinds.filter((row) => row.kind === kind).length;
    return NextResponse.json({
      ok: true,
      startedDares: dares.count || 0,
      startedTruths: truths.count || 0,
      startedPredictions: countKind("prediction"),
      startedRumours: countKind("rumour"),
      startedPromises: countKind("promise"),
      startedDeals: countKind("deal"),
      startedCustoms: countKind("custom"),
    });
  },
);
