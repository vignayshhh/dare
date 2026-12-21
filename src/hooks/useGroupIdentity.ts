"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { createUuid } from "@/utils/uuid";

export type IdentityKind = "profile" | "avatar" | "vibe" | "rule" | "origin" | "milestone" | "bucket" | "tradition" | "occurrence" | "lore";
export type IdentityEntry = {
  id: string; kind: IdentityKind; title: string; description: string; date: string; frequency: string;
  parentId: string; status: string; authorId: string; createdAt: string; mediaUrl: string;
  mediaType: "image" | "video" | ""; votes: string[]; displayName?: string;
};
export type IdentityDraft = Pick<IdentityEntry, "kind" | "title"> & Partial<Pick<IdentityEntry,
  "id" | "description" | "date" | "frequency" | "parentId" | "status" | "displayName">>;

const noEntries: IdentityEntry[] = [];
const bucket = "circle-identity";
const formats: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};

let database: Promise<IDBDatabase> | undefined;
function previewDatabase() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve,reject) => {
      const request = indexedDB.open("dare-identity-previews",1);
      request.onupgradeneeded = () => request.result.createObjectStore("circles");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => { database = undefined; throw error; });
  }
  return database;
}

// A read-modify-write inside one IndexedDB transaction also preserves edits from other tabs.
async function previewEntries(key: string, seed: IdentityEntry[], edit?: (rows: IdentityEntry[]) => IdentityEntry[]) {
  const db = await previewDatabase();
  return new Promise<IdentityEntry[]>((resolve,reject) => {
    const tx = db.transaction("circles",edit ? "readwrite" : "readonly");
    const store = tx.objectStore("circles");
    const request = store.get(key);
    let entries: IdentityEntry[];
    request.onsuccess = () => {
      entries = request.result ?? seed;
      try {
        if (edit) { entries = edit(entries); store.put(entries,key); }
      } catch (error) { tx.abort(); reject(error); }
    };
    tx.oncomplete = () => resolve(entries);
    tx.onabort = tx.onerror = () => reject(tx.error || new Error("Could not open this preview."));
  });
}

async function fileDataUrl(file: File) {
  return new Promise<string>((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read this file."));
    reader.readAsDataURL(file);
  });
}

type IdentityRow = {
  id: string; kind: IdentityKind; title: string; description: string; date: string | null; frequency: string;
  parent_id: string | null; author_id: string | null; created_at: string; status: string;
  media_path: string | null; media_type: IdentityEntry["mediaType"]; circle_identity_votes: {user_id:string}[];
};

async function readLive(circleId: string) {
  const client = getSupabaseBrowserClient();
  const rows: IdentityRow[] = [];
  let cursor = "";
  while (true) {
    let query = client.from("circle_identity_entries").select("*,circle_identity_votes(user_id)").eq("circle_id",circleId).order("id").limit(150);
    if (cursor) query = query.gt("id",cursor);
    const { data,error } = await query;
    if (error) throw error;
    rows.push(...(data ?? []) as IdentityRow[]);
    if (!data || data.length < 150) break;
    cursor = data[data.length-1].id;
  }
  const paths = rows.flatMap(row => row.media_path ? [row.media_path] : []);
  const signed = new Map<string,string>();
  for (let index=0; index<paths.length; index+=100) {
    const {data,error} = await client.storage.from(bucket).createSignedUrls(paths.slice(index,index+100),3600);
    if (error) throw error;
    for (const file of data ?? []) if (file.path && file.signedUrl) signed.set(file.path,file.signedUrl);
  }
  return rows.map((row): IdentityEntry => ({
    id:row.id, kind:row.kind, title:row.title, description:row.description, date:row.date || "", frequency:row.frequency,
    parentId:row.parent_id || "", authorId:row.author_id || "", createdAt:row.created_at, status:row.status,
    votes:row.circle_identity_votes.map(v => v.user_id), mediaUrl:signed.get(row.media_path || "") || "", mediaType:row.media_type,
  })).sort((a,b) => a.createdAt.localeCompare(b.createdAt));
}

function message(cause: unknown, fallback: string) {
  if (cause && typeof cause === "object" && "code" in cause && ["PGRST205","PGRST202","42P01","42883"].includes(String(cause.code))) {
    return "Shared group identity isn’t available for this Circle yet.";
  }
  return cause && typeof cause === "object" && "message" in cause ? String(cause.message) : fallback;
}

export function useGroupIdentity(circleId: string, userId: string, preview: boolean, seed: IdentityEntry[] = noEntries) {
  const session = useMemo(() => ({
    key: JSON.stringify([userId,circleId,preview]),active:false,version:0,
    pending: new Map<string,{id:string;path:string|null;uploaded:boolean}>(),
  }),[circleId,userId,preview]);
  const seedRef = useRef(seed);
  useEffect(() => { seedRef.current=seed; },[seed]);
  const [state,setState] = useState({key:"",entries:noEntries,loading:true,error:""});
  const reload = useCallback(async () => {
    const version = ++session.version;
    const current = () => session.active && version===session.version;
    try {
      const entries = preview ? await previewEntries(session.key,seedRef.current) : circleId && userId ? await readLive(circleId) : [];
      if (current()) setState({key:session.key,entries,loading:false,error:""});
    } catch (cause) {
      if (current()) setState(old => ({key:session.key,entries:old.key===session.key ? old.entries : noEntries,loading:false,error:message(cause,"Could not load the group identity.")}));
    }
  },[circleId,userId,preview,session]);
  useEffect(() => {
    session.active=true;
    void reload();
    const refresh = () => { if (!document.hidden) void reload(); };
    window.addEventListener("focus",refresh);
    const timer = window.setInterval(refresh,60000);
    return () => { session.active=false; window.removeEventListener("focus",refresh); window.clearInterval(timer); };
  },[session,reload]);

  async function save(draft: IdentityDraft, file?: File | null) {
    if (!session.active || (!preview && (!circleId || !userId))) throw new Error("Choose a Circle first.");
    const title = draft.title.trim();
    if ((!title && draft.kind!=="profile") || title.length>200) throw new Error("Use a title between 1 and 200 characters.");
    if ((draft.description?.length ?? 0)>6000 || (draft.frequency?.length ?? 0)>120) throw new Error("Please shorten your description or frequency.");
    const mediaType = file?.type.startsWith("video/") ? "video" : "image";
    if (file && (!formats[file.type] || !file.size || file.size>25*1024*1024)) throw new Error("Choose a JPG, PNG, WebP, MP4, WebM or MOV up to 25 MB.");
    if (file && mediaType==="video" && ["profile","avatar","origin","tradition"].includes(draft.kind)) throw new Error("Choose a photo for this section.");
    const id = draft.id || createUuid();
    if (preview) {
      const url = file ? await fileDataUrl(file) : "";
      await previewEntries(session.key,seedRef.current,entries => {
        const old = entries.find(row => row.id===id || (["profile","avatar"].includes(draft.kind) && row.kind===draft.kind));
        if (draft.kind==="vibe" && entries.some(row => row.id!==old?.id && row.kind==="vibe" && row.title.toLowerCase()===title.toLowerCase())) throw new Error("This vibe already exists.");
        const entry: IdentityEntry = {description:"",date:"",frequency:"",parentId:"",status:"active",authorId:userId,createdAt:new Date().toISOString(),
          votes:[],mediaUrl:"",mediaType:"",...old,...draft,title,id:old?.id ?? id,...(file ? {mediaType,mediaUrl:url} : {})};
        return old ? entries.map(row => row.id===old.id ? entry : row) : [...entries,entry];
      });
    } else {
      const client = getSupabaseBrowserClient();
      // If a publish response is lost, a retry uses the same entry and uploaded file.
      const key = JSON.stringify([draft,file?.name,file?.size,file?.lastModified]);
      const pending = session.pending.get(key) ?? {id,path:file ? `${circleId}/${userId}/${createUuid()}.${formats[file.type]}` : null,uploaded:false};
      session.pending.set(key,pending);
      const {path} = pending;
      if (path && file && !pending.uploaded) {
        const {error} = await client.storage.from(bucket).upload(path,file,{contentType:file.type});
        if (error && !/already exists/i.test(error.message)) throw new Error(message(error,"Could not upload this file."));
        pending.uploaded=true;
      }
      const {error} = await client.rpc("save_circle_identity_entry",{p_circle:circleId,p_id:pending.id,p_draft:{...draft,title},p_path:path});
      if (error) {
        if (/^[0-9A-Z]{5}$/.test(error.code)) {
          if (path) await client.storage.from(bucket).remove([path]);
          session.pending.delete(key);
        }
        throw new Error(error.code==="23505" ? "This entry already exists." : message(error,"Could not save this entry."));
      }
      session.pending.delete(key);
    }
    if (session.active) await reload();
  }
  async function vote(id: string, selected: boolean) {
    if (!session.active) return;
    if (preview) {
      await previewEntries(session.key,seedRef.current,entries => entries.map(row => row.id===id ? {
        ...row,votes:selected ? Array.from(new Set([...row.votes,userId])) : row.votes.filter(v => v!==userId),
      } : row));
    } else {
      const {error} = await getSupabaseBrowserClient().rpc("vote_circle_identity",{p_circle:circleId,p_entry:id,p_selected:selected});
      if (error) throw new Error(message(error,"Could not update your vote."));
    }
    if (session.active) await reload();
  }
  const visible = state.key===session.key ? state : {entries:noEntries,loading:true,error:""};
  return {entries:visible.entries,loading:visible.loading,error:visible.error,reload,save,vote};
}
export type GroupIdentityModel = ReturnType<typeof useGroupIdentity>;
