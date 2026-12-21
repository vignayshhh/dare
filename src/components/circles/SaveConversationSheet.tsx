"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, BookmarkPlus, Check, ImagePlus, Plus, Search, Smile, X } from "lucide-react";
import type { CircleChatMessage } from "@/middleware/services/circle-chat.service";
import { circleMemoriesService, type CircleMemoryAlbum, type CircleMemoryPost } from "@/middleware/services/circle-memories.service";
import { circleConversationMemoriesService, type ConversationMemory } from "@/middleware/services/circle-conversation-memories.service";
import "./conversation-memories.css";

type Destination = "choose" | "collection" | "new_collection" | "joke" | "new_joke";

export function SaveConversationSheet({ circleId, userId, messages, onClose, onSaved }: {
  circleId: string; userId: string; messages: CircleChatMessage[];
  onClose: () => void; onSaved: (destination: string) => void;
}) {
  const ordered = useMemo(() => [...messages].sort((a, b) => a.seq - b.seq), [messages]);
  const [destination, setDestination] = useState<Destination>("choose");
  const [albums, setAlbums] = useState<CircleMemoryAlbum[]>([]);
  const [jokes, setJokes] = useState<ConversationMemory[]>([]);
  const [moreAlbums, setMoreAlbums] = useState(false);
  const [moreJokes, setMoreJokes] = useState(false);
  const [posts, setPosts] = useState<CircleMemoryPost[]>([]);
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState(() => {
    const first = ordered.find(message => message.body.trim())?.body.trim().replace(/\s+/g, " ") || "A Circle conversation";
    return first.length > 52 ? `${first.slice(0, 49).trimEnd()}…` : first;
  });
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumDescription, setAlbumDescription] = useState("");
  const [jokeTitle, setJokeTitle] = useState("");
  const [jokeDescription, setJokeDescription] = useState("");
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [showRelated, setShowRelated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) onClose(); }; window.addEventListener("keydown", onEscape); return () => window.removeEventListener("keydown", onEscape); }, [busy, onClose]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      circleMemoriesService.list(circleId, 50),
      circleConversationMemoriesService.list(circleId, "inside_joke", null, 50),
      circleMemoriesService.eligiblePosts(circleId, 40),
    ]).then(([collectionRows, jokeRows, postRows]) => {
      if (!alive) return;
      setAlbums(collectionRows);
      setJokes(jokeRows);
      setMoreAlbums(collectionRows.length === 50);
      setMoreJokes(jokeRows.length === 50);
      setPosts(postRows.filter(post => Boolean(post.mediaUrl)));
    }).catch(() => { if (alive) setError("Memories could not load. Try again."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [circleId]);

  const save = async (input: {
    kind: "conversation" | "inside_joke"; albumId?: string; newAlbumTitle?: string;
    newAlbumDescription?: string; conversationId?: string; memoryTitle: string; description?: string;
  }) => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      await circleConversationMemoriesService.save({
        circleId, kind: input.kind, albumId: input.albumId,
        newAlbumTitle: input.newAlbumTitle, newAlbumDescription: input.newAlbumDescription,
        conversationId: input.conversationId, title: input.memoryTitle,
        description: input.description || "", messageIds: ordered.map(message => message.id),
        postIds: input.kind === "inside_joke" ? selectedPostIds : [],
      });
      onSaved(input.kind === "inside_joke" ? "Inside Jokes" : "Collection");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save these messages.");
    } finally { setBusy(false); }
  };
  const filteredAlbums = albums.filter(album => album.title.toLowerCase().includes(search.toLowerCase()));
  const filteredJokes = jokes.filter(joke => `${joke.title} ${joke.description}`.toLowerCase().includes(search.toLowerCase()));
  const loadMore = async (type: "collection" | "joke") => {
    setBusy(true); setError("");
    try {
      if (type === "collection") {
        const next = await circleMemoriesService.list(circleId, 50, albums.length);
        setAlbums(current => [...current, ...next]); setMoreAlbums(next.length === 50);
      } else {
        const next = await circleConversationMemoriesService.list(circleId, "inside_joke", null, 50, jokes.length);
        setJokes(current => [...current, ...next]); setMoreJokes(next.length === 50);
      }
    } catch { setError("More Memories could not load."); }
    finally { setBusy(false); }
  };

  return createPortal(<div className="conversation-save-backdrop" onClick={() => !busy && onClose()}>
    <section className="conversation-save-sheet" role="dialog" aria-modal="true" aria-label="Save to Memories" onClick={event => event.stopPropagation()}>
      <div className="conversation-save-grip" aria-hidden="true" />
      <header>
        {destination !== "choose" ? <button type="button" aria-label="Back" onClick={() => { setDestination("choose"); setError(""); setSearch(""); }}><ArrowLeft size={20} /></button> : <span aria-hidden="true" />}
        <div><small>KEEP THE LORE</small><h2>Save to Memories</h2></div>
        <button type="button" aria-label="Close" autoFocus disabled={busy} onClick={onClose}><X size={20} /></button>
      </header>
      <div className="conversation-save-excerpt"><span>{ordered.length} {ordered.length === 1 ? "message" : "messages"} selected</span>
        {ordered.slice(0, 2).map(message => <p key={message.id}><strong>{message.author_name}</strong>{message.body || "Photo"}</p>)}
        {ordered.length > 2 && <small>+ {ordered.length - 2} more in this exchange</small>}
      </div>
      {loading ? <p className="conversation-save-note">Loading Memories…</p> : destination === "choose" ? <div className="conversation-save-options">
        <button type="button" onClick={() => setDestination("collection")}><span><BookmarkPlus size={23} /></span><strong>Save to a Collection</strong><small>Keep this conversation with the photos, posts and moments around it.</small></button>
        <button type="button" onClick={() => setDestination("joke")}><span><Smile size={23} /></span><strong>Add to Inside Jokes</strong><small>Make an iconic exchange part of your Circle’s lore.</small></button>
      </div> : destination === "collection" ? <div className="conversation-save-flow">
        <label>Conversation title<input value={title} maxLength={100} onChange={event => setTitle(event.target.value)} /></label>
        <label className="conversation-save-search"><Search size={17} /><input aria-label="Search collections" placeholder="Search collections" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="conversation-save-list">{filteredAlbums.map(album => <button type="button" key={album.id} disabled={busy || !title.trim() || (album.contribution === "creator" && album.creatorId !== userId)} onClick={() => void save({ kind: "conversation", albumId: album.id, memoryTitle: title })}>
          <span className="conversation-save-cover">{album.coverUrl ? <img src={album.coverUrl} alt="" /> : <BookmarkPlus size={20} />}</span><span><strong>{album.title}</strong><small>{album.itemCount} moments{album.contribution === "creator" && album.creatorId !== userId ? " · Creator only" : ""}</small></span><Plus size={18} />
        </button>)}{!filteredAlbums.length && <p className="conversation-save-note">No matching collections yet.</p>}</div>
        {moreAlbums && <button type="button" className="conversation-save-more" disabled={busy} onClick={() => void loadMore("collection")}>Load more collections</button>}
        <button type="button" className="conversation-save-new" onClick={() => setDestination("new_collection")}><Plus size={18} /> Create a new collection</button>
      </div> : destination === "new_collection" ? <div className="conversation-save-flow">
        <label>Collection name<input autoFocus maxLength={100} placeholder="The Great Movie Argument" value={albumTitle} onChange={event => setAlbumTitle(event.target.value)} /></label>
        <label>Description <small>optional</small><textarea maxLength={500} placeholder="The night nobody agreed on a film…" value={albumDescription} onChange={event => setAlbumDescription(event.target.value)} /></label>
        <label>Conversation title<input maxLength={100} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <button type="button" className="conversation-save-primary" disabled={busy || !title.trim() || !albumTitle.trim()} onClick={() => void save({ kind: "conversation", newAlbumTitle: albumTitle, newAlbumDescription: albumDescription, memoryTitle: title })}>{busy ? "Saving…" : "Create collection & save"}</button>
      </div> : destination === "joke" ? <div className="conversation-save-flow">
        <p className="conversation-save-note">Add this exchange to a running joke, or start a new one.</p>
        <label className="conversation-save-search"><Search size={17} /><input aria-label="Search inside jokes" placeholder="Search inside jokes" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="conversation-save-list">{filteredJokes.map(joke => <button type="button" key={joke.id} disabled={busy} onClick={() => void save({ kind: "inside_joke", conversationId: joke.id, memoryTitle: joke.title })}><span className="conversation-save-cover joke"><Smile size={20} /></span><span><strong>{joke.title}</strong><small>{joke.messageCount} messages · add to this joke</small></span><Plus size={18} /></button>)}{!filteredJokes.length && <p className="conversation-save-note">No inside jokes yet. Start the first one.</p>}</div>
        {moreJokes && <button type="button" className="conversation-save-more" disabled={busy} onClick={() => void loadMore("joke")}>Load more Inside Jokes</button>}
        <button type="button" className="conversation-save-related-toggle" onClick={() => setShowRelated(value => !value)}><ImagePlus size={17} /> Related photos & videos <span>{selectedPostIds.length ? `${selectedPostIds.length} selected` : "Optional"}</span></button>
        {showRelated && <div className="conversation-save-related">{posts.length ? posts.map(post => <button type="button" key={post.id} aria-pressed={selectedPostIds.includes(post.id)} onClick={() => setSelectedPostIds(current => current.includes(post.id) ? current.filter(id => id !== post.id) : current.length < 12 ? [...current, post.id] : current)}><img src={post.mediaUrl!} alt={post.caption || "Circle moment"} />{selectedPostIds.includes(post.id) && <Check size={16} />}</button>) : <p className="conversation-save-note">No related Circle media yet.</p>}</div>}
        <button type="button" className="conversation-save-new" onClick={() => setDestination("new_joke")}><Plus size={18} /> Create an Inside Joke</button>
      </div> : <div className="conversation-save-flow">
        <label>What do you call it?<input autoFocus maxLength={100} placeholder="Bro Has a Plan" value={jokeTitle} onChange={event => setJokeTitle(event.target.value)} /></label>
        <label>What’s the story? <small>optional</small><textarea maxLength={500} placeholder="It started at 2 AM when…" value={jokeDescription} onChange={event => setJokeDescription(event.target.value)} /></label>
        <button type="button" className="conversation-save-related-toggle" onClick={() => setShowRelated(value => !value)}><ImagePlus size={17} /> Related photos & videos <span>{selectedPostIds.length ? `${selectedPostIds.length} selected` : "Optional"}</span></button>
        {showRelated && <div className="conversation-save-related">{posts.length ? posts.map(post => <button type="button" key={post.id} aria-pressed={selectedPostIds.includes(post.id)} onClick={() => setSelectedPostIds(current => current.includes(post.id) ? current.filter(id => id !== post.id) : current.length < 12 ? [...current, post.id] : current)}><img src={post.mediaUrl!} alt={post.caption || "Circle moment"} />{selectedPostIds.includes(post.id) && <Check size={16} />}</button>) : <p className="conversation-save-note">No related Circle media yet.</p>}</div>}
        <button type="button" className="conversation-save-primary" disabled={busy || !jokeTitle.trim()} onClick={() => void save({ kind: "inside_joke", memoryTitle: jokeTitle, description: jokeDescription })}>{busy ? "Saving…" : "Save Inside Joke"}</button>
      </div>}
      {error && <p role="alert" className="conversation-save-error">{error}</p>}
    </section>
  </div>, document.body);
}
