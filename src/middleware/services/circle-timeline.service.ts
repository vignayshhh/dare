"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type CircleTimelineItem = {
  id: string; sourceId: string; type: "post" | "dare" | "truth" | "prediction" | "promise" | "deal" | "rumour" | "custom" | "verdict";
  title: string; actorId: string; targetId?: string | null; createdAt: string; milestoneAt: string | null; resolvedAt?: string | null;
  status: string; mediaUrl: string | null; mediaType: string | null;
  poll?: { choiceOne: string; choiceTwo: string; votesOne: number; votesTwo: number; total: number };
};

function titleFromPayload(value: unknown): string {
  if (!value || typeof value !== "object") return "Circle activity";
  const row = value as Record<string, unknown>;
  for (const key of ["text", "statement", "question", "promise", "title", "event", "deal", "rumour"]) {
    if (typeof row[key] === "string" && row[key]) return row[key] as string;
  }
  return "Circle activity";
}
function mediaFromMetadata(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.media_url === "string" && row.media_url) return row.media_url;
  if (typeof row.photoUrl === "string" && row.photoUrl) return row.photoUrl;
  if (Array.isArray(row.media_urls) && typeof row.media_urls[0] === "string") return row.media_urls[0];
  return null;
}

export const circleTimelineService = {
  async list(circleId: string, limitPerType = 20, offset = 0): Promise<CircleTimelineItem[]> {
    const db = getSupabaseBrowserClient();
    const limit = Math.max(1, Math.min(limitPerType, 50));
    const from = Math.max(0, offset), to = from + limit - 1;
    const [posts, dares, truths, predictions, drama, verdicts] = await Promise.all([
      db.from("posts").select("id,author_id,body,metadata,created_at").eq("circle_id",circleId).order("created_at",{ascending:false}).range(from,to),
      db.from("dares").select("id,creator_id,receiver_id,title,body,status,expires_at,created_at").eq("circle_id",circleId).order("created_at",{ascending:false}).range(from,to),
      db.from("truths").select("id,creator_id,receiver_id,question,status,created_at").eq("circle_id",circleId).order("created_at",{ascending:false}).range(from,to),
      db.from("predictions").select("id,author_id,body,closes_at,verdict,created_at").eq("circle_id",circleId).order("created_at",{ascending:false}).range(from,to),
      db.from("drama_posts").select("id,creator_id,kind,payload,resolution,resolved_at,created_at").eq("circle_id",circleId).order("created_at",{ascending:false}).range(from,to),
      db.from("verdicts").select("id,author_id,question,media_url,media_type,choice_one_text,choice_two_text,choice_one_votes,choice_two_votes,total_votes,closed_at,archived_at,created_at").eq("circle_id",circleId).order("created_at",{ascending:false}).range(from,to),
    ]);
    for (const result of [posts,dares,truths,predictions,drama]) if (result.error) throw result.error;
    const items: CircleTimelineItem[] = [
      ...(posts.data || []).map((row) => ({ id:`post:${row.id}`,sourceId:row.id,type:"post" as const,title:row.body || "Shared a moment",actorId:row.author_id,createdAt:row.created_at,milestoneAt:null,status:"posted",mediaUrl:mediaFromMetadata(row.metadata),mediaType:typeof row.metadata?.media_type === "string" ? row.metadata.media_type : null })),
      ...(dares.data || []).map((row) => ({ id:`dare:${row.id}`,sourceId:row.id,type:"dare" as const,title:row.body || row.title,actorId:row.creator_id,targetId:row.receiver_id,createdAt:row.created_at,milestoneAt:row.expires_at,status:row.status?.toLowerCase() || "pending",mediaUrl:null,mediaType:null })),
      ...(truths.data || []).map((row) => ({ id:`truth:${row.id}`,sourceId:row.id,type:"truth" as const,title:row.question,actorId:row.creator_id,targetId:row.receiver_id,createdAt:row.created_at,milestoneAt:null,status:row.status?.toLowerCase() || "open",mediaUrl:null,mediaType:null })),
      ...(predictions.data || []).map((row) => ({ id:`prediction:${row.id}`,sourceId:row.id,type:"prediction" as const,title:row.body,actorId:row.author_id,createdAt:row.created_at,milestoneAt:row.closes_at,status:row.verdict || "open",mediaUrl:null,mediaType:null })),
      ...(drama.data || []).map((row) => ({ id:`${row.kind}:${row.id}`,sourceId:row.id,type:(["promise","deal","rumour","custom","prediction"].includes(row.kind) ? row.kind : "custom") as CircleTimelineItem["type"],title:titleFromPayload(row.payload),actorId:row.creator_id,targetId:row.payload?.subject?.type==="friend"&&typeof row.payload?.subject?.id==="string"?row.payload.subject.id:row.kind==="promise"&&row.payload?.audience==="friend"&&typeof row.payload?.targetId==="string"?row.payload.targetId:null,createdAt:row.created_at,milestoneAt:[row.payload?.deadline,row.payload?.dueAt,row.payload?.resolutionDate,row.payload?.closesAt].find((value)=>typeof value==="string") as string || null,resolvedAt:row.resolved_at || null,status:row.resolution || (row.resolved_at ? "resolved" : "open"),mediaUrl:mediaFromMetadata(row.payload),mediaType:null })),
      ...(verdicts.data || []).filter((row)=>Boolean(row.closed_at || row.archived_at)).map((row)=>({id:`verdict:${row.id}`,sourceId:row.id,type:"verdict" as const,title:row.question,actorId:row.author_id,createdAt:row.created_at,milestoneAt:null,resolvedAt:row.closed_at || row.archived_at || null,status:"closed",mediaUrl:row.media_url || null,mediaType:row.media_type || null,poll:{choiceOne:row.choice_one_text,choiceTwo:row.choice_two_text,votesOne:row.choice_one_votes,total:row.total_votes,votesTwo:row.choice_two_votes}})),
    ];
    return items.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  },
};
