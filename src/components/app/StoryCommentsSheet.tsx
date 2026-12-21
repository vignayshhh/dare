"use client";

import { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { storyCommentService, type StoryComment } from "../../middleware/services/story-comment.service";
import "./story-social-sheet.css";

export function StoryCommentsSheet({ storyId, currentUserId, previewMode = false, onClose }: { storyId: string; currentUserId: string; previewMode?: boolean; onClose: () => void }) {
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (previewMode) {
      setComments([
        { id: `${storyId}-sample-1`, authorId: "sample-maya", authorName: "Maya", authorAvatar: "/images/feed-avatars/maya.webp", body: "Okay, we need the full story 👀", createdAt: new Date().toISOString() },
        { id: `${storyId}-sample-2`, authorId: "sample-arjun", authorName: "Arjun", authorAvatar: "/images/feed-avatars/arjun.webp", body: "This deserves a dare next.", createdAt: new Date().toISOString() },
      ]);
      setLoading(false);
      return () => { active = false; };
    }
    setLoading(true);
    storyCommentService.list(storyId).then((items) => {
      if (active) setComments(items);
    }).catch(() => {
      if (active) setError("Comments couldn't load. Try again.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [storyId, previewMode]);

  const submit = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      if (previewMode) {
        setComments((items) => [{ id: `sample-${Date.now()}`, authorId: "sample-you", authorName: "You", authorAvatar: "", body: text.trim(), createdAt: new Date().toISOString() }, ...items]);
        setText("");
        return;
      }
      await storyCommentService.create(storyId, currentUserId, text);
      setText("");
      setComments(await storyCommentService.list(storyId));
    } catch {
      setError("Comment couldn't be posted. Try again.");
    } finally {
      setSending(false);
    }
  };

  return <div className="story-comments-backdrop absolute inset-0 z-[80] flex items-end bg-black/65" role="presentation" onClick={(event) => { event.stopPropagation(); onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label="Story comments" className="story-comments-sheet flex w-full flex-col text-white" onClick={(event) => event.stopPropagation()}>
      <div className="story-social-handle" aria-hidden="true" />
      <header className="story-comments-header flex items-center justify-between"><h2>Comments <span>{comments.length}</span></h2><button type="button" onClick={onClose} aria-label="Close story comments" className="story-social-close"><X size={20} /></button></header>
      <div className="story-comments-list min-h-0 flex-1 overflow-y-auto" aria-live="polite">
        {loading ? <p className="py-8 text-center text-sm text-white/55">Loading comments…</p> : comments.length === 0 && !error ? <p className="py-8 text-center text-sm text-white/55">Start the conversation.</p> : comments.map((comment) => <div key={comment.id} className="story-comment-row flex items-start gap-3"><Avatar src={comment.authorAvatar} alt={comment.authorName} size="sm" userId={comment.authorId} /><div className="min-w-0 flex-1"><span className="story-comment-author text-sm font-bold">{comment.authorName}</span><p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-white/90">{comment.body}</p></div></div>)}
      </div>
      {error && <p role="alert" className="pb-2 text-xs text-red-300">{error}</p>}
      <form className="story-comment-compose flex items-center gap-2" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <input aria-label="Write a story comment" value={text} onChange={(event) => setText(event.target.value)} maxLength={1000} placeholder="Add a comment…" className="min-w-0 flex-1 rounded-full px-4 py-3 text-white outline-none placeholder:text-white/45" />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Post story comment" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40"><Send size={18} /></button>
      </form>
    </section>
  </div>;
}
