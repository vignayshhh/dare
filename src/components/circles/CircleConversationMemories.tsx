"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowUpRight, BookmarkPlus, Check, ImagePlus, MessageCircle, Search, Smile, Trash2, X } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { circleChatService } from "@/middleware/services/circle-chat.service";
import { circleMemoriesService, type CircleMemoryAlbum } from "@/middleware/services/circle-memories.service";
import { circleConversationMemoriesService, type ConversationMemory, type ConversationMemoryMessage, type ConversationMemoryRef, type ConversationMemoryPost } from "@/middleware/services/circle-conversation-memories.service";
import { openCardSource } from "@/lib/cardSource";
import "./conversation-memories.css";

type Member = { id: string; name: string; avatarUrl?: string };
const formatDate = (value: string | null) => value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Date unavailable";
const formatTime = (value: string) => new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

function MemoryBubble({ message, members }: { message: ConversationMemoryMessage; members: Member[] }) {
  const person = members.find(member => member.id === message.authorId);
  return <div className={`conversation-memory-bubble${message.available ? "" : " is-unavailable"}`}>
    <span className="conversation-memory-avatar"><Avatar src={person?.avatarUrl || ""} userId={message.authorId || undefined} alt={message.authorName || "Circle member"} fallbackText={message.authorName || "?"} size={29} disableRealtime /></span>
    <span><strong>{message.available ? message.authorName : "Message unavailable"}</strong><span>{message.available ? message.body || (message.imagePath ? "Photo" : message.interactionKind ? `${message.interactionKind} card` : "Message") : "Deleted or no longer accessible"}</span></span>
  </div>;
}

function ConversationCard({ memory, members, onOpen }: { memory: ConversationMemory; members: Member[]; onOpen: () => void }) {
  return <button type="button" className={`conversation-memory-card${memory.kind === "inside_joke" ? " is-joke" : ""}`} onClick={onOpen}>
    <span className="conversation-memory-card-top"><span>{memory.kind === "inside_joke" ? <Smile size={15} /> : <MessageCircle size={15} />}{memory.kind === "inside_joke" ? "INSIDE JOKE" : "SAVED CONVERSATION"}</span><ArrowUpRight size={17} /></span>
    <strong className="conversation-memory-card-title">{memory.title}</strong>
    {memory.description && <span className="conversation-memory-card-description">{memory.description}</span>}
    <span className="conversation-memory-preview">{memory.preview.map((message, index) => <MemoryBubble key={`${memory.id}-${index}`} message={message} members={members} />)}</span>
    <span className="conversation-memory-card-footer"><span>{memory.messageCount} {memory.messageCount === 1 ? "message" : "messages"}</span><span>{formatDate(memory.firstAt)}</span></span>
  </button>;
}

function MemoryPhoto({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let alive = true; void circleChatService.imageUrl(path).then(value => { if (alive) setUrl(value); }).catch(() => { if (alive) setUrl(null); }); return () => { alive = false; }; }, [path]);
  return url ? <img src={url} alt="Photo from the original conversation" loading="lazy" /> : <span className="conversation-memory-photo-fallback"><ImagePlus size={17} /> Photo unavailable</span>;
}

export function CircleConversationMemories({ circleId, albumId = null, albumTitle, members, userId, onOpenPost, onChanged, initialMemoryId = null, onMemoryClosed }: {
  circleId: string; albumId?: string | null; albumTitle?: string; members: Member[]; userId: string | null;
  onOpenPost: (postId: string) => void; onChanged?: () => void; initialMemoryId?: string | null; onMemoryClosed?: () => void;
}) {
  const kind = albumId ? "conversation" : "inside_joke";
  const [items, setItems] = useState<ConversationMemory[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  useEffect(() => { const timer = window.setTimeout(() => setSearchQuery(search.trim()), 180); return () => window.clearTimeout(timer); }, [search]);
  const [selectedId, setSelectedId] = useState<string | null>(initialMemoryId);
  useEffect(() => { if (initialMemoryId) setSelectedId(initialMemoryId); }, [initialMemoryId]);
  const closeSelected = () => { setSelectedId(null); onMemoryClosed?.(); };
  const [detail, setDetail] = useState<{ memory: ConversationMemory; messages: ConversationMemoryRef[]; posts: ConversationMemoryPost[]; hasMore: boolean } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOffset, setDetailOffset] = useState(60);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [moveTarget, setMoveTarget] = useState("");
  const [albums, setAlbums] = useState<CircleMemoryAlbum[]>([]);
  const listRequest = useRef(0);
  useEffect(() => { if (!selectedId) return; const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") closeSelected(); }; window.addEventListener("keydown", onEscape); return () => window.removeEventListener("keydown", onEscape); }, [selectedId, onMemoryClosed]);

  const reload = useCallback(async () => {
    const request = ++listRequest.current;
    setLoading(true); setError("");
    try { const rows = await circleConversationMemoriesService.list(circleId, kind, albumId, 30, 0, searchQuery); if (request === listRequest.current) { setItems(rows); setOffset(30); setHasMore(rows.length === 30); } }
    catch { if (request === listRequest.current) setError("Saved conversations could not load. Try again."); }
    finally { if (request === listRequest.current) setLoading(false); }
  }, [circleId, kind, albumId, searchQuery]);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!selectedId) { setDetail(null); setEditing(false); return; }
    let alive = true; setDetailLoading(true); setError("");
    void circleConversationMemoriesService.detail(selectedId).then(value => {
      if (!alive) return;
      setDetail(value); setDetailOffset(60); setEditTitle(value.memory.title);
      setEditDescription(value.memory.description); setMoveTarget(value.memory.albumId || "");
    }).catch(() => { if (alive) setError("This saved conversation could not be opened."); })
      .finally(() => { if (alive) setDetailLoading(false); });
    return () => { alive = false; };
  }, [selectedId]);
  useEffect(() => {
    if (!selectedId || kind !== "conversation") return;
    let alive = true;
    void circleMemoriesService.list(circleId, 50).then(rows => { if (alive) setAlbums(rows); }).catch(() => {});
    return () => { alive = false; };
  }, [selectedId, circleId, kind]);
  const visible = items;
  const refreshDetail = async () => { if (selectedId) setDetail(await circleConversationMemoriesService.detail(selectedId)); };
  const mutate = async (action: () => Promise<void>, message: string, refreshOpen = true) => {
    if (busy) return;
    setBusy(true); setError("");
    try { await action(); await reload(); if (refreshOpen) await refreshDetail(); onChanged?.(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : message); }
    finally { setBusy(false); }
  };
  const memory = detail?.memory;
  const contributors = detail ? [...new Set([detail.memory.creatorId, ...detail.messages.map(item => item.addedBy), ...detail.posts.map(item => item.addedBy)])].map(id => members.find(person => person.id === id)?.name || "Circle member") : [];

  return <section className="conversation-memories-section">
    {kind === "inside_joke" && <div className="conversation-memories-heading"><span><Smile size={20} /></span><div><small>THE GROUP LORE</small><h3>Inside Jokes</h3><p>The lines that became legends.</p></div></div>}
    {kind === "conversation" && <div className="conversation-memories-heading"><span><MessageCircle size={20} /></span><div><small>FROM THE GROUP CHAT</small><h3>Conversations</h3><p>Saved exchanges in {albumTitle || "this collection"}.</p></div></div>}
    {kind === "inside_joke" && items.length > 0 && <label className="conversation-memories-search"><Search size={17} /><input aria-label="Search inside jokes" placeholder="Search your Circle’s jokes" value={search} onChange={event => setSearch(event.target.value)} /></label>}
    {loading ? <p className="conversation-memories-empty">Loading saved conversations…</p> : error && !items.length ? <p className="conversation-memories-empty" role="alert">{error} <button type="button" onClick={() => void reload()}>Retry</button></p> : visible.length ? <div className="conversation-memories-grid">{visible.map(item => <ConversationCard key={item.id} memory={item} members={members} onOpen={() => setSelectedId(item.id)} />)}</div> : <div className="conversation-memories-empty"><BookmarkPlus size={22} /><strong>{kind === "inside_joke" ? "Every Circle has a first inside joke." : "No conversations saved here yet."}</strong><span>{search ? "Try another search." : "Hold a message in group chat to save the exchange here."}</span></div>}
    {hasMore && <button type="button" className="conversation-memories-more" disabled={busy} onClick={async () => { setBusy(true); try { const next = await circleConversationMemoriesService.list(circleId, kind, albumId, 30, offset, searchQuery); setItems(current => [...current, ...next]); setOffset(value => value + 30); setHasMore(next.length === 30); } catch { setError("More memories could not load."); } finally { setBusy(false); } }}>See more</button>}
    {selectedId && createPortal(<div className="conversation-memory-view-backdrop" onClick={closeSelected}><section className="conversation-memory-view" role="dialog" aria-modal="true" aria-label="Saved conversation" onClick={event => event.stopPropagation()}>
      <header><button type="button" aria-label="Back to Memories" autoFocus onClick={closeSelected}><ArrowLeft size={21} /></button><span>{kind === "inside_joke" ? "INSIDE JOKE" : albumTitle || "COLLECTION"}</span><button type="button" aria-label="Close" onClick={closeSelected}><X size={20} /></button></header>
      {detailLoading ? <p className="conversation-memories-empty">Opening conversation…</p> : detail && memory ? <>
        <div className="conversation-memory-view-intro"><span>{memory.kind === "inside_joke" ? <Smile size={22} /> : <MessageCircle size={22} />}</span><h2>{memory.title}</h2>{memory.description && <p>{memory.description}</p>}<small>{memory.messageCount} {memory.messageCount === 1 ? "message" : "messages"} · {formatDate(memory.firstAt)} · Saved by {members.find(person => person.id === memory.creatorId)?.name || "Circle member"}</small><small>Contributors: {contributors.join(", ")}</small></div>
        <div className="conversation-memory-view-thread">{detail.messages.map(item => <article key={item.refId} className={item.available ? "" : "is-unavailable"}>
          <div className="conversation-memory-thread-head"><span className="conversation-memory-avatar"><Avatar src={members.find(member => member.id === item.authorId)?.avatarUrl || ""} userId={item.authorId || undefined} alt={item.authorName || "Circle member"} fallbackText={item.authorName || "?"} size={33} disableRealtime /></span><span><strong>{item.available ? item.authorName : "Message unavailable"}</strong><small>{formatDate(item.createdAt)} · {formatTime(item.createdAt)}</small></span></div>
          <div className="conversation-memory-thread-content">{item.available ? <>{item.interactionKind && <small className="conversation-memory-context-label">{item.interactionKind} from the group chat</small>}{item.replyPreview && <blockquote><strong>Reply to {item.replyPreview.author_name}</strong><span>{item.replyPreview.body || "Photo"}</span></blockquote>}{item.body && <p>{item.body}</p>}{item.imagePath && <MemoryPhoto path={item.imagePath} />}</> : <p>This original message was deleted or is no longer accessible.</p>}</div>
          <div className="conversation-memory-thread-actions">{item.available && item.id && <button type="button" onClick={() => openCardSource({ kind: "message", id: item.id!, circleId })}>Open in chat <ArrowUpRight size={14} /></button>}{userId && (item.addedBy === userId || memory.creatorId === userId) && <button type="button" disabled={busy} onClick={() => void mutate(() => circleConversationMemoriesService.removeMessage(item.refId), "Could not remove message.")}>Remove</button>}</div>
        </article>)}{detail.hasMore && <button type="button" className="conversation-memories-more" disabled={busy} onClick={async () => { setBusy(true); try { const next = await circleConversationMemoriesService.detail(selectedId, 60, detailOffset); setDetail(current => current ? { ...current, messages: [...current.messages, ...next.messages], hasMore: next.hasMore } : next); setDetailOffset(value => value + 60); } catch { setError("More messages could not load."); } finally { setBusy(false); } }}>Load more messages</button>}</div>
        {detail.posts.length > 0 && <div className="conversation-memory-view-related"><h3>Related moments</h3><div>{detail.posts.map(item => <div key={item.id}><button type="button" onClick={() => item.post && onOpenPost(item.post.id)}>{item.post?.mediaUrl ? <img src={item.post.mediaUrl} alt={item.post.caption || "Related Circle moment"} /> : <span>{item.post?.caption || "Post unavailable"}</span>}</button>{userId && (item.addedBy === userId || memory.creatorId === userId) && <button type="button" disabled={busy} aria-label="Remove related moment" onClick={() => void mutate(() => circleConversationMemoriesService.removePost(item.id), "Could not remove moment.")}><X size={15} /></button>}</div>)}</div></div>}
        {userId === memory.creatorId && <div className="conversation-memory-manage"><h3>Manage memory</h3>{editing ? <div className="conversation-memory-edit"><label>Title<input maxLength={100} value={editTitle} onChange={event => setEditTitle(event.target.value)} /></label><label>Description<textarea maxLength={500} value={editDescription} onChange={event => setEditDescription(event.target.value)} /></label><div><button type="button" disabled={busy || !editTitle.trim()} onClick={() => void mutate(async () => { await circleConversationMemoriesService.update(memory.id, { title: editTitle, description: editDescription }); setEditing(false); }, "Could not update memory.")}><Check size={16} /> Save changes</button><button type="button" onClick={() => setEditing(false)}>Cancel</button></div></div> : <button type="button" onClick={() => setEditing(true)}>Edit title & description</button>}
          {memory.kind === "conversation" && albums.length > 1 && <label>Move to collection<select value={moveTarget} onChange={event => setMoveTarget(event.target.value)}>{albums.map(album => <option key={album.id} value={album.id} disabled={album.contribution === "creator" && album.creatorId !== userId}>{album.title}</option>)}</select><button type="button" disabled={busy || !moveTarget || moveTarget === memory.albumId} onClick={() => void mutate(async () => { await circleConversationMemoriesService.move(memory.id, moveTarget); setSelectedId(null); }, "Could not move conversation.", false)}>Move</button></label>}
          <button type="button" className="conversation-memory-delete" disabled={busy} onClick={() => { if (window.confirm("Remove this saved conversation? The original chat messages will stay.")) void mutate(async () => { await circleConversationMemoriesService.remove(memory.id); setSelectedId(null); }, "Could not remove conversation.", false); }}><Trash2 size={16} /> Remove saved conversation</button>
        </div>}
        <p className="conversation-memory-view-note">This memory shows the original messages as they are now. Deleted or inaccessible messages are marked above.</p>
      </> : <p className="conversation-memories-empty">This conversation is unavailable.</p>}
      {error && <p role="alert" className="conversation-save-error">{error}</p>}
    </section></div>, document.body)}
  </section>;
}
