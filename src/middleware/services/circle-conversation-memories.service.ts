"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CircleChatMessage } from "./circle-chat.service";
import type { CircleMemoryPost } from "./circle-memories.service";

export type ConversationMemoryKind = "conversation" | "inside_joke";
export type ConversationMemoryMessage = {
  id: string | null;
  authorId: string | null;
  authorName: string | null;
  body: string | null;
  imagePath: string | null;
  replyPreview: { author_name: string; body: string } | null;
  interactionKind: string | null;
  createdAt: string;
  seq: number;
  available: boolean;
};
export type ConversationMemory = {
  id: string;
  circleId: string;
  albumId: string | null;
  kind: ConversationMemoryKind;
  title: string;
  description: string;
  creatorId: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  firstAt: string | null;
  lastAt: string | null;
  preview: ConversationMemoryMessage[];
};
export type ConversationMemoryRef = ConversationMemoryMessage & { refId: string; addedBy: string };
export type ConversationMemoryPost = { id: string; addedBy: string; post: CircleMemoryPost | null };

type RawPreview = {
  id: string | null; author_id: string | null; author_name: string | null;
  body: string | null; image_path: string | null; created_at: string | null;
  reply_preview: { author_name: string; body: string } | null; interaction_kind: string | null;
  original_created_at: string; original_seq: number;
};
type RawSummary = {
  id: string; circle_id: string; album_id: string | null; kind: ConversationMemoryKind;
  title: string; description: string; creator_id: string; created_at: string; updated_at: string;
  message_count: number | string; first_at: string | null; last_at: string | null; preview: RawPreview[] | null;
};
type RawRef = { id: string; message_id: string | null; original_seq: number; original_created_at: string; added_by: string };
type RawPost = { id: string; author_id: string; body: string; metadata: Record<string, unknown> | null; created_at: string };

function mapPreview(row: RawPreview): ConversationMemoryMessage {
  return {
    id: row.id, authorId: row.author_id, authorName: row.author_name,
    body: row.body, imagePath: row.image_path, replyPreview: row.reply_preview,
    interactionKind: row.interaction_kind,
    createdAt: row.created_at || row.original_created_at,
    seq: Number(row.original_seq), available: Boolean(row.id),
  };
}
function mapSummary(row: RawSummary): ConversationMemory {
  return {
    id: row.id, circleId: row.circle_id, albumId: row.album_id, kind: row.kind,
    title: row.title, description: row.description, creatorId: row.creator_id,
    createdAt: row.created_at, updatedAt: row.updated_at,
    messageCount: Number(row.message_count) || 0, firstAt: row.first_at, lastAt: row.last_at,
    preview: (row.preview || []).map(mapPreview),
  };
}
function postMedia(metadata: Record<string, unknown> | null): string | null {
  const direct = metadata?.media_url;
  if (typeof direct === "string" && direct) return direct;
  const urls = metadata?.media_urls;
  return Array.isArray(urls) && typeof urls[0] === "string" ? urls[0] : null;
}

export const circleConversationMemoriesService = {
  async list(circleId: string, kind: ConversationMemoryKind, albumId: string | null = null, limit = 30, offset = 0, search = ""): Promise<ConversationMemory[]> {
    const { data, error } = await getSupabaseBrowserClient().rpc("list_circle_memory_conversations", {
      p_circle: circleId, p_kind: kind, p_album: albumId,
      p_limit: Math.max(1, Math.min(limit, 50)), p_offset: Math.max(0, offset),
      p_search: search.trim() || null,
    });
    if (error) throw error;
    return ((data || []) as RawSummary[]).map(mapSummary);
  },

  async detail(id: string, limit = 60, offset = 0): Promise<{ memory: ConversationMemory; messages: ConversationMemoryRef[]; posts: ConversationMemoryPost[]; hasMore: boolean }> {
    const db = getSupabaseBrowserClient();
    const { data: conversation, error: conversationError } = await db.from("circle_memory_conversations")
      .select("id,circle_id,album_id,kind,title,description,creator_id,created_at,updated_at").eq("id", id).single();
    if (conversationError || !conversation) throw conversationError || new Error("Memory unavailable.");
    const pageSize = Math.max(1, Math.min(limit, 60));
    const [{ data: refs, error: refsError }, { data: postRefs, error: postsError }, { count, error: countError }] = await Promise.all([
      db.from("circle_memory_message_refs").select("id,message_id,original_seq,original_created_at,added_by")
        .eq("conversation_id", id).order("original_seq", { ascending: true }).range(offset, offset + pageSize),
      db.from("circle_memory_conversation_posts").select("id,post_id,added_by").eq("conversation_id", id).order("created_at", { ascending: false }).limit(12),
      db.from("circle_memory_message_refs").select("id", { count: "exact", head: true }).eq("conversation_id", id),
    ]);
    if (refsError || postsError || countError) throw refsError || postsError || countError;
    const typedRefs = ((refs || []) as RawRef[]).slice(0, pageSize);
    const totalMessages = Math.max(count ?? 0, offset + typedRefs.length);
    const ids = typedRefs.map(row => row.message_id).filter((value): value is string => Boolean(value));
    const postIds = (postRefs || []).map(row => row.post_id);
    const [{ data: messageRows, error: messageError }, { data: postRows, error: postError }] = await Promise.all([
      ids.length ? db.from("circle_chat_messages").select("id,author_id,author_name,body,image_path,reply_preview,interaction_kind,created_at,seq")
        .in("id", ids).eq("circle_id", conversation.circle_id) : Promise.resolve({ data: [], error: null }),
      postIds.length ? db.from("posts").select("id,author_id,body,metadata,created_at")
        .in("id", postIds).eq("circle_id", conversation.circle_id) : Promise.resolve({ data: [], error: null }),
    ]);
    if (messageError || postError) throw messageError || postError;
    const messagesById = new Map(((messageRows || []) as Pick<CircleChatMessage, "id" | "author_id" | "author_name" | "body" | "image_path" | "reply_preview" | "interaction_kind" | "created_at" | "seq">[]).map(row => [row.id, row]));
    const postsById = new Map(((postRows || []) as RawPost[]).map(row => [row.id, {
      id: row.id, authorId: row.author_id, caption: row.body || "", mediaUrl: postMedia(row.metadata),
      mediaType: typeof row.metadata?.media_type === "string" ? row.metadata.media_type : null,
      createdAt: row.created_at,
    } satisfies CircleMemoryPost]));
    const messages: ConversationMemoryRef[] = typedRefs.map(ref => {
      const original = ref.message_id ? messagesById.get(ref.message_id) : null;
      return {
        refId: ref.id, addedBy: ref.added_by, id: original?.id || null,
        authorId: original?.author_id || null, authorName: original?.author_name || null,
        body: original?.body || null, imagePath: original?.image_path || null,
        replyPreview: original?.reply_preview || null, interactionKind: original?.interaction_kind || null,
        createdAt: original?.created_at || ref.original_created_at,
        seq: Number(ref.original_seq), available: Boolean(original),
      };
    });
    return {
      memory: {
        id: conversation.id, circleId: conversation.circle_id, albumId: conversation.album_id,
        kind: conversation.kind as ConversationMemoryKind, title: conversation.title,
        description: conversation.description, creatorId: conversation.creator_id,
        createdAt: conversation.created_at, updatedAt: conversation.updated_at,
        messageCount: totalMessages, firstAt: messages[0]?.createdAt || null,
        lastAt: messages[messages.length - 1]?.createdAt || null, preview: messages.slice(0, 3),
      },
      messages,
      posts: (postRefs || []).map(row => ({ id: row.id, addedBy: row.added_by, post: postsById.get(row.post_id) || null })),
      hasMore: (refs || []).length > pageSize || offset + typedRefs.length < totalMessages,
    };
  },

  async save(input: {
    circleId: string; kind: ConversationMemoryKind; albumId?: string | null;
    newAlbumTitle?: string; newAlbumDescription?: string; conversationId?: string | null;
    title: string; description: string; messageIds: string[]; postIds?: string[];
  }): Promise<string> {
    const { data, error } = await getSupabaseBrowserClient().rpc("save_circle_memory_conversation", {
      p_circle: input.circleId, p_kind: input.kind, p_album: input.albumId || null,
      p_new_album_title: input.newAlbumTitle || null, p_new_album_description: input.newAlbumDescription || "",
      p_conversation: input.conversationId || null, p_title: input.title.trim(),
      p_description: input.description.trim(), p_message_ids: [...new Set(input.messageIds)],
      p_post_ids: [...new Set(input.postIds || [])],
    });
    if (error || typeof data !== "string") throw error || new Error("Could not save conversation.");
    return data;
  },

  async update(id: string, patch: { title?: string; description?: string }): Promise<void> {
    const payload: Record<string, string> = {};
    if (patch.title !== undefined) payload.title = patch.title.trim();
    if (patch.description !== undefined) payload.description = patch.description.trim();
    const { error } = await getSupabaseBrowserClient().from("circle_memory_conversations").update(payload).eq("id", id);
    if (error) throw error;
  },
  async move(id: string, albumId: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().rpc("move_circle_memory_conversation", {
      p_conversation: id, p_album: albumId,
    });
    if (error) throw error;
  },
  async removeMessage(refId: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().from("circle_memory_message_refs").delete().eq("id", refId);
    if (error) throw error;
  },
  async removePost(refId: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().from("circle_memory_conversation_posts").delete().eq("id", refId);
    if (error) throw error;
  },
  async remove(id: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().from("circle_memory_conversations").delete().eq("id", id);
    if (error) throw error;
  },
};
