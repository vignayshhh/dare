"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { createUuid } from "@/utils/uuid";
import { emptyMembers, type MemberDraft, type MembersSnapshot } from "@/components/circles/members/model";

export async function membersRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabaseBrowserClient().rpc(name, args);
  if (error) {
    if (["PGRST202", "42P01", "42883"].includes(error.code)) throw new Error("Members stories aren’t available yet. Please try again after the app is updated.");
    throw new Error(error.message);
  }
  return data as T;
}

export function useCircleMembers(circleId: string, userId: string) {
  const [snapshot, setSnapshot] = useState<MembersSnapshot>(emptyMembers);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const version = useRef(0);
  const active = useRef(true);
  const reload = useCallback(async () => {
    if (!active.current) return;
    const request = ++version.current;
    try {
      const result = await membersRpc<MembersSnapshot>("circle_members_snapshot", { p_circle: circleId });
      const media = result.entries.filter(e=>e.data.mediaPath);
      for (let offset=0;offset<media.length;offset+=100) {
        const batch=media.slice(offset,offset+100);
        const {data:signed}=await getSupabaseBrowserClient().storage.from("circle-member-media").createSignedUrls(batch.map(e=>e.data.mediaPath!),3600);
        for (const entry of batch) entry.data.mediaUrl=signed?.find(s=>s.path===entry.data.mediaPath)?.signedUrl;
      }
      if (active.current && request === version.current) { setSnapshot(result); setError(""); setLoading(false); }
    } catch (cause) {
      if (active.current && request === version.current) { setError(cause instanceof Error ? cause.message : "Could not load Members."); setLoading(false); }
    }
  }, [circleId]);
  useEffect(() => {
    active.current=true;
    setSnapshot(emptyMembers); setLoading(true); void reload();
    const refresh = () => { if (!document.hidden) void reload(); };
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => { active.current=false; window.removeEventListener("focus", refresh); window.clearInterval(timer); };
  }, [reload, userId]);
  async function action<T = void>(action: string, id: string, value: unknown = null) {
    const result = await membersRpc<T>("circle_member_action", { p_circle: circleId, p_action: action, p_id: id, p_value: value });
    const removed=action==="remove" ? snapshot.entries.find(e=>e.id===id && e.author_id===userId) : undefined;
    if(removed?.data.mediaPath) await getSupabaseBrowserClient().storage.from("circle-member-media").remove([removed.data.mediaPath]);
    await reload();
    return result;
  }
  async function save(draft: MemberDraft, file?: File) {
    let uploaded="";
    const oldPath=snapshot.entries.find(e=>e.id===draft.id)?.data.mediaPath;
    const storage=getSupabaseBrowserClient().storage.from("circle-member-media");
    if (file) {
      const formats:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"};
      if (!formats[file.type] || !file.size || file.size>25*1024*1024) throw new Error("Choose a JPG, PNG, WebP, MP4 or WebM up to 25 MB.");
      uploaded=`${circleId}/${userId}/${createUuid()}.${formats[file.type]}`;
      const {error}=await storage.upload(uploaded,file,{contentType:file.type,upsert:false});
      if(error)throw new Error(error.message);
      draft={...draft,data:{...draft.data,mediaPath:uploaded}};
    }
    try { await membersRpc("save_circle_member_entry", { p_circle: circleId, p_id: draft.id || createUuid(), p_draft: draft }); }
    catch(cause){if(uploaded)await storage.remove([uploaded]);throw cause;}
    if(oldPath && draft.data?.mediaPath!==oldPath) await storage.remove([oldPath]);
    await reload();
  }
  return { ...snapshot, loading, error, reload, action, save };
}
export type MembersModel = ReturnType<typeof useCircleMembers>;
