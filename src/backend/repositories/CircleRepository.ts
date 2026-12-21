import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/apiClient";

export type Circle = {
  id: string;
  chatEpoch: string;
  darrenEnabled: boolean;
  ownerId: string;
  name: string;
  avatar: string;
  invitePermission: "owner" | "members";
  createdAt: string;
  members: { id: string; name: string; avatar: string }[];
};
export type DarrenPreferences = { analyzeMessages: boolean; mutedCategories: string[] };
export type DarrenMemberPrivacy = { user_id: string; analyze_messages: boolean; muted_categories: string[] };
export type DarrenPending = {
  id: string;
  circle_id: string;
  message_id: string;
  category: "promise" | "deal" | "dare" | "prediction";
  title: string;
  description: string;
  subject_id: string;
  proposer_id: string;
  status: "awaiting_confirmation" | "accepted" | "declined" | "dismissed" | "expired";
  created_at: string;
  expires_at: string;
  activity_id: string | null;
};
export type CircleInvitation = {
  id: string;
  code: string;
  token: string;
  expiresAt: string;
  uses: number;
  maxUses: number;
  revoked: boolean;
};
export type CircleInvitePreview = {
  circleId: string;
  name: string;
  avatar: string;
  inviter: string;
  memberCount: number;
  alreadyMember: boolean;
  expiresAt: string;
};
export type CircleEvent = {
  id: string;
  name: string;
  description: string;
  startsAt: string | null;
  completedAt: string | null;
  creatorId: string;
};
export type CircleMemory = {
  sourceTable?: "dares" | "truths" | "drama_posts" | "circle_jail_cases" | "circle_events" | "posts" | "event_media";
  id: string;
  title: string;
  kind: string;
  createdAt: string;
  mediaUrl?: string;
  mediaType?: "image" | "video" | "audio";
  sourceId?: string;
  eventId?: string;
};
export type CircleEventMessage = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
};

export class CircleRepository {
  async eventMessages(eventId: string): Promise<CircleEventMessage[]> {
    const conversationId = await this.rpc<string>(
      "get_circle_event_conversation",
      { p_event: eventId },
    );
    const { data, error } = await getSupabaseBrowserClient()
      .from("messages")
      .select("id,sender_id,body,created_at")
      .eq("conversation_id", conversationId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (data ?? [])
      .reverse()
      .map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        body: m.body,
        createdAt: m.created_at,
      }));
  }
  async sendEventMessage(eventId: string, body: string) {
    if (!body.trim() || body.length > 2000)
      throw new Error("Write a message up to 2,000 characters.");
    const conversationId = await this.rpc<string>(
      "get_circle_event_conversation",
      { p_event: eventId },
    );
    await this.rpc("send_message", {
      p_conversation_id: conversationId,
      p_body: body.trim(),
      p_media_bucket: null,
      p_media_path: null,
      p_reply_to_id: null,
    });
  }
  async aura(circleId: string, userId: string): Promise<number> {
    const { data, error } = await getSupabaseBrowserClient()
      .from("circle_aura")
      .select("current_aura")
      .eq("circle_id", circleId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data?.current_aura ?? 100;
  }
  async memberIds(circleId: string): Promise<string[]> {
    const { data, error } = await getSupabaseBrowserClient()
      .from("circle_members")
      .select("user_id")
      .eq("circle_id", circleId);
    if (error) throw new Error(error.message);
    return (data ?? []).map((m) => m.user_id);
  }
  async events(circleId: string): Promise<CircleEvent[]> {
    const { data, error } = await getSupabaseBrowserClient()
      .from("circle_events")
      .select("*")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      startsAt: r.starts_at,
      completedAt: r.completed_at,
      creatorId: r.creator_id,
    }));
  }
  async createEvent(
    circleId: string,
    creatorId: string,
    name: string,
    startsAt: string | null,
  ) {
    if (!startsAt) throw new Error("An Event start time is required.");
    const { error } = await getSupabaseBrowserClient().rpc("create_circle_event", {
      p_circle: circleId,
      p_name: name.trim(),
      p_description: "",
      p_starts_at: startsAt,
      p_ends_at: null,
      p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      p_event_type: "other",
      p_cover_asset_id: null,
      p_location: null,
    });
    if (error) throw new Error(error.message);
  }
  async completeEvent(id: string) {
    const { error } = await getSupabaseBrowserClient().rpc("transition_circle_event", {
      p_event: id,
      p_action: "complete",
      p_expected_version: null,
      p_starts_at: null,
      p_ends_at: null,
      p_reason: null,
      p_new_organizer: null,
    });
    if (error) throw new Error(error.message);
  }
  async memories(circleId: string, eventId?: string): Promise<CircleMemory[]> {
    const db = getSupabaseBrowserClient();
    let posts = db
      .from("posts")
      .select("id,body,metadata,created_at")
      .eq("circle_id", circleId)
      .order("created_at", { ascending: false })
      .limit(100);
    let dares = db
      .from("dares")
      .select("id,title,body,created_at")
      .eq("circle_id", circleId)
      .eq("status", "COMPLETED")
      .order("created_at", { ascending: false })
      .limit(100);
    let drama = db
      .from("drama_posts")
      .select("id,kind,payload,created_at")
      .eq("circle_id", circleId)
      .not("resolved_at", "is", null)
      .order("created_at", { ascending: false })
      .limit(100);
    if (eventId) {
      posts = posts.eq("event_id", eventId);
      dares = dares.eq("event_id", eventId);
      drama = drama.eq("event_id", eventId);
    }
    let truths = db.from("truths").select("id,question,created_at").eq("circle_id",circleId).eq("status","ANSWERED").order("created_at",{ascending:false}).limit(100);
    if (eventId) truths = truths.eq("event_id",eventId);
    const jail = eventId ? Promise.resolve({data:[],error:null}) : db.from("circle_jail_cases").select("id,reason,created_at,status").eq("circle_id",circleId).neq("status","open").order("created_at",{ascending:false}).limit(100);
    const events = eventId ? Promise.resolve({data: [], error: null}) : db.from("circle_events").select("id,name,description,completed_at,created_at").eq("circle_id", circleId).eq("lifecycle", "completed").order("completed_at", { ascending: false }).limit(100);
    const results = await Promise.all([posts, dares, drama, truths, jail, events]);
    for (const r of results) if (r.error) throw new Error(r.error.message);
    return [
      ...(results[0].data ?? []).map((r: any) => ({
        id: r.id,
        title: r.body || "Circle moment",
        kind: "post",
        createdAt: r.created_at,
        mediaUrl: r.metadata?.media_url,
        mediaType: r.metadata?.media_type === "video" || r.metadata?.media_type === "audio" ? r.metadata.media_type : r.metadata?.media_url ? "image" : undefined,
        sourceId: r.id,
      })),
      ...(results[1].data ?? []).map((r: any) => ({
        id: r.id,
        title: r.body || r.title,
        kind: "completed dare",
        sourceTable: "dares" as const,
        createdAt: r.created_at,
        sourceId: r.id,
      })),
      ...(results[2].data ?? []).map((r: any) => ({
        id: r.id,
        title:
          r.payload?.text || r.payload?.event || r.payload?.promise ||
          r.payload?.title ||
          r.payload?.question ||
          r.payload?.statement ||
          "A story to remember",
        kind: r.kind,
        sourceTable: "drama_posts" as const,
        createdAt: r.created_at,
        sourceId: r.id,
      })),
      ...(results[3].data ?? []).map((r: any) => ({ id:r.id,title:r.question,kind:"answered truth",createdAt:r.created_at,sourceTable:"truths" as const,sourceId:r.id })),
      ...(results[4].data ?? []).map((r: any) => ({ id:r.id,title:r.reason,kind:`Jail ? ${r.status}`,createdAt:r.created_at,sourceTable:"circle_jail_cases" as const,sourceId:r.id })),
      ...(results[5].data ?? []).map((r: any) => ({ id:`event-${r.id}`, title:r.name, kind:"event memory", createdAt:r.completed_at || r.created_at, sourceTable:"circle_events" as const, sourceId:r.id, eventId:r.id })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async list(): Promise<Circle[]> {
    const db = getSupabaseBrowserClient();
    const fields = "id,chat_epoch,owner_id,name,avatar,invite_permission,created_at,circle_members(user_id,profiles!circle_members_user_id_fkey(display_name,username,avatar_url))";
    let { data, error } = await db
      .from("circles")
      .select(`darren_enabled,${fields}`)
      .is("deleted_at", null)
      .order("created_at");
    // Allow sign-in against databases awaiting the optional Darren migration.
    // Only this missing column is recoverable; permission and other errors surface.
    if (
      error &&
      (error.code === "42703" || error.code === "PGRST204") &&
      /\bdarren_enabled\b/.test(error.message)
    ) {
      const fallback = await db.from("circles").select(fields)
        .is("deleted_at", null).order("created_at");
      data = fallback.data;
      error = fallback.error;
    }
    if (error) throw new Error(error.message);
    return (data ?? []).map((row: any) => ({
      id: row.id,
      chatEpoch: row.chat_epoch,
      darrenEnabled: row.darren_enabled === true,
      ownerId: row.owner_id,
      name: row.name,
      avatar: row.avatar,
      invitePermission: row.invite_permission,
      createdAt: row.created_at,
      members: (row.circle_members ?? []).map((m: any) => ({
        id: m.user_id,
        name: m.profiles?.display_name || m.profiles?.username || "Friend",
        avatar: m.profiles?.avatar_url || "",
      })),
    }));
  }
  async rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await getSupabaseBrowserClient().rpc(name, args);
    if (error) throw new Error(error.message);
    return data as T;
  }
  create(name: string, avatar: string) {
    return this.rpc<string>("create_circle", {
      p_name: name,
      p_avatar: avatar,
    });
  }
  manage(id: string, action: string, value?: string) {
    if (action === "darren") return this.rpc<void>("set_circle_darren", { p_circle: id, p_enabled: value === "true" });
    return this.rpc<void>("manage_circle", {
      p_circle: id,
      p_action: action,
      p_value: value ?? null,
    });
  }
  async darrenPreferences(): Promise<DarrenPreferences> {
    const { data: auth, error: authError } = await getSupabaseBrowserClient().auth.getUser();
    if (authError) throw new Error(authError.message);
    if (!auth.user) throw new Error("Sign in first");
    const { data, error } = await getSupabaseBrowserClient().from("darren_preferences")
      .select("analyze_messages,muted_categories").eq("user_id", auth.user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return { analyzeMessages: data?.analyze_messages === true, mutedCategories: data?.muted_categories ?? [] };
  }
  async setDarrenPreferences(value: DarrenPreferences): Promise<DarrenPreferences> {
    const row = await this.rpc<{ analyze_messages: boolean; muted_categories: string[] }>("set_darren_preferences", {
      p_analyze_messages: value.analyzeMessages,
      p_muted_categories: value.mutedCategories,
    });
    return { analyzeMessages: row.analyze_messages, mutedCategories: row.muted_categories };
  }
  darrenOptedOutMembers(circleId: string): Promise<string[]> {
    return this.rpc<string[]>("darren_opted_out_members", { p_circle: circleId });
  }
  darrenMemberPrivacy(circleId: string): Promise<DarrenMemberPrivacy[]> {
    return this.rpc<DarrenMemberPrivacy[]>("darren_member_privacy", { p_circle: circleId });
  }
  async darrenSuggestions(circleId: string, messageIds: string[]): Promise<DarrenPending[]> {
    if (messageIds.length === 0) return [];
    const { data, error } = await getSupabaseBrowserClient().from("darren_suggestions")
      .select("id,circle_id,message_id,category,title,description,subject_id,proposer_id,status,created_at,expires_at,activity_id")
      .eq("circle_id", circleId).in("message_id", messageIds.slice(-100));
    if (error) throw new Error(error.message);
    return (data ?? []) as DarrenPending[];
  }
  claimDarrenSuggestion(value: { circleId: string; messageId: string; category: string; title: string; description: string; subjectId: string }): Promise<DarrenPending> {
    return apiFetch<DarrenPending>("/api/circles/darren/claim", {
      method: "POST",
      body: JSON.stringify({ messageId: value.messageId, category: value.category, subjectId: value.subjectId }),
    });
  }
  respondDarrenSuggestion(id: string, response: "accept" | "decline"): Promise<DarrenPending> {
    return apiFetch<DarrenPending>("/api/circles/darren/respond", {
      method: "POST",
      body: JSON.stringify({ id, accept: response === "accept" }),
    });
  }
  dismissDarrenSuggestion(id: string): Promise<DarrenPending> {
    return this.rpc<DarrenPending>("dismiss_darren_suggestion", { p_id: id });
  }
  async invite(id: string): Promise<CircleInvitation> {
    const row = await this.rpc<any>("create_circle_invitation", {
      p_circle: id,
    });
    return this.mapInvite(Array.isArray(row) ? row[0] : row);
  }
  async invitations(id: string): Promise<CircleInvitation[]> {
    const { data, error } = await getSupabaseBrowserClient()
      .from("circle_invitations")
      .select("*")
      .eq("circle_id", id)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(this.mapInvite);
  }
  private mapInvite(row: any): CircleInvitation {
    return {
      id: row.id,
      code: row.code,
      token: row.token,
      expiresAt: row.expires_at,
      uses: row.uses,
      maxUses: row.max_uses,
      revoked: !!row.revoked_at,
    };
  }
}
