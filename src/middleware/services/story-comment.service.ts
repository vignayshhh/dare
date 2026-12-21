import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { userService } from "./user.service";
import { getDefaultAvatarUrl } from "@/utils/placeholderImages";

export interface StoryComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  body: string;
  createdAt: string;
}

export const storyCommentService = {
  async list(storyId: string): Promise<StoryComment[]> {
    const { data, error } = await getSupabaseBrowserClient()
      .from("story_comments")
      .select("id,author_id,body,created_at")
      .eq("story_id", storyId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    const rows = data ?? [];
    const authorIds: string[] = rows.map((row) => String(row.author_id));
    const profiles = await Promise.all([...new Set<string>(authorIds)].map(async (id) => [id, await userService.getProfile(id)] as const));
    const byId = new Map(profiles);
    return rows.map((row) => {
      const profile = byId.get(row.author_id);
      return {
        id: row.id,
        authorId: row.author_id,
        authorName: profile?.display_name || profile?.username || "Someone",
        authorAvatar: profile?.avatar_url || getDefaultAvatarUrl(row.author_id),
        body: row.body,
        createdAt: row.created_at,
      };
    });
  },
  async create(storyId: string, authorId: string, body: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().from("story_comments").insert({ story_id: storyId, author_id: authorId, body: body.trim() });
    if (error) throw error;
  },
};
