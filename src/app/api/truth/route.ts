import "server-only";
import { NextResponse } from "next/server";
import { withSecurity } from "../_lib/withSecurity";
import { LIMITS } from "../_lib/rateLimit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { validateCardPhoto, attachCardPhoto } from "../_lib/cardPhoto";
import {
  areUsersFriends,
  cleanText,
  createAlert,
  createFeedEvent,
  getDisplayProfile,
  publishChallengeFanout,
  truthResponse,
} from "../_lib/socialMutations";

export const POST = withSecurity(
  { rateLimit: LIMITS.POST_CREATE },
  async (req, ctx) => {
    const body = (await req.json().catch(() => ({}))) as {
      receiverId?: unknown;
      question?: unknown;
      votingDurationSeconds?: unknown;
      sourceRef?: unknown;
      photoUrl?: unknown;
    };
    const receiverId = cleanText(body.receiverId, 128);
    const question = cleanText(body.question, 500);
    if (!receiverId || receiverId === ctx.uid || !question) {
      return NextResponse.json({ error: "bad request" }, { status: 400 });
    }
    const requestedDuration = Number(body.votingDurationSeconds);
    const votingDurationSeconds = Number.isFinite(requestedDuration)
      ? Math.trunc(requestedDuration)
      : 604800;
    if (votingDurationSeconds < 3600 || votingDurationSeconds > 2592000) {
      return NextResponse.json({ error: "bad_voting_duration" }, { status: 400 });
    }
    const photo = await validateCardPhoto(body.photoUrl, ctx.uid);
    if (photo === null) return NextResponse.json({ error: "invalid_photo" }, { status: 400 });

    const areFriends = await areUsersFriends(ctx.uid, receiverId);
    if (!areFriends) {
      return NextResponse.json({ error: "not_friends" }, { status: 403 });
    }

    const legacy = {
      challenger_id: ctx.uid,
      receiver_id: receiverId,
      question,
      state: "SENT",
      votes: { truth: 0, lie: 0, total: 0 },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      answered_at: null,
      reviewed_at: null,
    };
    const { data: inserted, error } = await (getSupabaseAdminClient() as any).from("truths").insert({
      creator_id: ctx.uid, receiver_id: receiverId, question, status: "OPEN", visibility: "FRIENDS",
      voting_duration_seconds: votingDurationSeconds,
      photo_url: photo?.url ?? null,
      ...(body.sourceRef ? { source_ref: body.sourceRef } : {}),
    }).select("id,source_ref,photo_url,created_at,updated_at,voting_duration_seconds").single();
    if (error) throw error;
    if (photo) await attachCardPhoto(photo.assetId, "truth", inserted.id);

    const actor = await getDisplayProfile(ctx.uid).catch(() => ({
      name: "Someone",
      username: "someone",
      avatar: "",
    }));
    await Promise.all([
      createAlert({
        userId: receiverId,
        type: "TRUTH_RECEIVED",
        entityId: inserted.id,
        actorId: ctx.uid,
        message: `${actor.name} asked you a truth`,
        metadata: { question, actorName: actor.name, actorUsername: actor.username },
      }).catch(() => {}),
      createFeedEvent({
        userId: ctx.uid,
        eventType: "truth_received",
        relatedTruthId: inserted.id,
        eventData: { challengerId: ctx.uid, receiverId, question, votingDurationSeconds },
      }).catch(() => {}),
      publishChallengeFanout({
        kind: "truth",
        sourceId: inserted.id,
        actorId: ctx.uid,
        participantIds: [receiverId],
        createdAt: new Date().toISOString(),
      }).catch(() => {}),
    ]);

    return NextResponse.json({
      ok: true,
      truth: truthResponse(inserted.id, {
        source_ref: inserted.source_ref,
        photo_url: inserted.photo_url,
        challenger_id: ctx.uid,
        receiver_id: receiverId,
        question,
        state: "SENT",
        votes: { truth: 0, lie: 0, total: 0 },
        created_at: inserted.created_at,
        updated_at: inserted.updated_at,
        voting_duration_seconds: inserted.voting_duration_seconds,
      }),
    });
  },
);
