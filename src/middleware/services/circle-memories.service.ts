"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type CircleMemoryPost = {
  id: string; authorId: string; caption: string; mediaUrl: string | null;
  mediaType: string | null; createdAt: string;
};
export type CircleMemoryItem = { id: string; postId: string; addedBy: string; createdAt: string; post: CircleMemoryPost | null };
export type CircleMemoryAlbum = {
  id: string; circleId: string; creatorId: string; title: string; description: string;
  coverPostId: string | null; visibility: "circle" | "creator";
  contribution: "all" | "creator"; createdAt: string; updatedAt: string;
  itemCount: number; items: CircleMemoryItem[]; coverUrl: string | null;
};

const postColumns = "id,author_id,body,metadata,created_at";
type RawPost = { id: string; author_id: string; body: string; metadata: Record<string, unknown> | null; created_at: string };
type RawAlbumSummary = {
  id: string; circle_id: string; creator_id: string; title: string; description: string;
  cover_post_id: string | null; fallback_post_id: string | null;
  visibility: "circle" | "creator"; contribution: "all" | "creator";
  created_at: string; updated_at: string; item_count: number | string;
};
function postMedia(metadata: Record<string, unknown> | null): string | null {
  const direct = metadata?.media_url;
  if (typeof direct === "string" && direct) return direct;
  const first = metadata?.media_urls;
  return Array.isArray(first) && typeof first[0] === "string" ? first[0] : null;
}
function mapPost(row: RawPost): CircleMemoryPost {
  return { id: row.id, authorId: row.author_id, caption: row.body || "", mediaUrl: postMedia(row.metadata), mediaType: typeof row.metadata?.media_type === "string" ? row.metadata.media_type : null, createdAt: row.created_at };
}

export const circleMemoriesService = {
  async eligiblePosts(circleId: string, limit = 60, offset = 0): Promise<CircleMemoryPost[]> {
    const { data, error } = await getSupabaseBrowserClient().from("posts")
      .select(postColumns).eq("circle_id", circleId).order("created_at", { ascending: false })
      .order("id", { ascending: false }).range(Math.max(0, offset), Math.max(0, offset) + Math.min(limit, 60) - 1);
    if (error) throw error;
    return ((data || []) as RawPost[]).map(mapPost);
  },

  async list(circleId: string, limit = 30, offset = 0): Promise<CircleMemoryAlbum[]> {
    const db = getSupabaseBrowserClient();
    const { data, error } = await db.rpc("list_circle_memory_albums", {
      p_circle: circleId, p_limit: Math.max(1, Math.min(limit, 50)), p_offset: Math.max(0, offset),
    });
    if (error) throw error;
    const rows = (data || []) as RawAlbumSummary[];
    if (!rows.length) return [];
    const postIds = [...new Set(rows.flatMap((row) => [row.cover_post_id, row.fallback_post_id]).filter((id): id is string => Boolean(id)))];
    const { data: postRows, error: postError } = postIds.length
      ? await db.from("posts").select(postColumns).in("id", postIds).limit(100)
      : { data: [], error: null };
    if (postError) throw postError;
    const posts = new Map(((postRows || []) as RawPost[]).map((row) => [row.id, mapPost(row)]));
    return rows.map((row) => ({
        id: row.id, circleId: row.circle_id, creatorId: row.creator_id, title: row.title,
        description: row.description, coverPostId: row.cover_post_id,
        visibility: row.visibility, contribution: row.contribution,
        createdAt: row.created_at, updatedAt: row.updated_at,
        itemCount: Number(row.item_count) || 0, items: [],
        coverUrl: (row.cover_post_id && posts.get(row.cover_post_id)?.mediaType?.toLowerCase() !== "video" && posts.get(row.cover_post_id)?.mediaUrl)
          || (row.fallback_post_id && posts.get(row.fallback_post_id)?.mediaType?.toLowerCase() !== "video" && posts.get(row.fallback_post_id)?.mediaUrl) || null,
    }));
  },

  async getItems(albumId: string, limit = 30, offset = 0): Promise<CircleMemoryItem[]> {
    const db = getSupabaseBrowserClient();
    const from = Math.max(0, offset), to = from + Math.max(1, Math.min(limit, 50)) - 1;
    const { data: rows, error } = await db.from("circle_memory_items")
      .select("id,post_id,added_by,created_at").eq("album_id", albumId)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to);
    if (error) throw error;
    if (!rows?.length) return [];
    const { data: postRows, error: postError } = await db.from("posts").select(postColumns)
      .in("id", rows.map((row) => row.post_id)).limit(50);
    if (postError) throw postError;
    const posts = new Map(((postRows || []) as RawPost[]).map((row) => [row.id, mapPost(row)]));
    return rows.map((row) => ({
      id: row.id, postId: row.post_id, addedBy: row.added_by,
      createdAt: row.created_at, post: posts.get(row.post_id) || null,
    }));
  },

  async create(input: { circleId: string; title: string; description: string; visibility: "circle" | "creator"; contribution: "all" | "creator"; postIds: string[]; coverPostId: string | null }): Promise<string> {
    const { data, error } = await getSupabaseBrowserClient().rpc("create_circle_memory", {
      p_circle: input.circleId, p_title: input.title.trim(), p_description: input.description.trim(),
      p_visibility: input.visibility, p_contribution: input.contribution,
      p_cover_post: input.coverPostId, p_post_ids: [...new Set(input.postIds)],
    });
    if (error || typeof data !== "string") throw error || new Error("Could not create memory.");
    return data;
  },

  async addPosts(albumId: string, postIds: string[]): Promise<void> {
    const db = getSupabaseBrowserClient();
    const { data: auth, error: authError } = await db.auth.getUser();
    if (authError || !auth.user) throw authError || new Error("Sign in to add moments.");
    const { error } = await db.from("circle_memory_items").upsert(
      [...new Set(postIds)].map((postId) => ({ album_id: albumId, post_id: postId, added_by: auth.user!.id })),
      { onConflict: "album_id,post_id", ignoreDuplicates: true },
    );
    if (error) throw error;
  },
  async update(albumId: string, patch: Partial<Pick<CircleMemoryAlbum, "title" | "description" | "coverPostId" | "visibility" | "contribution">>): Promise<void> {
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title.trim();
    if (patch.description !== undefined) payload.description = patch.description.trim();
    if (patch.coverPostId !== undefined) payload.cover_post_id = patch.coverPostId;
    if (patch.visibility !== undefined) payload.visibility = patch.visibility;
    if (patch.contribution !== undefined) payload.contribution = patch.contribution;
    const { error } = await getSupabaseBrowserClient().from("circle_memory_albums").update(payload).eq("id", albumId);
    if (error) throw error;
  },
  async removeItem(itemId: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().from("circle_memory_items").delete().eq("id", itemId);
    if (error) throw error;
  },
  async delete(albumId: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().from("circle_memory_albums").delete().eq("id", albumId);
    if (error) throw error;
  },
};
