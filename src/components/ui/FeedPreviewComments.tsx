"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mic, Send, Square, Trash2, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { FeedPreviewVoiceReply } from "./FeedPreviewVoiceReply";

type CommentBody =
  | { text: string }
  | { src: string; durationSeconds: number; transcript: string };

type PreviewComment = {
  id: string;
  author: string;
  avatar?: string;
  time: string;
  body: CommentBody;
  parentId?: string;
};

const sampleComments: PreviewComment[] = [
  {
    id: "riya",
    author: "Riya",
    avatar: "/images/feed-avatars/riya.webp",
    time: "18m",
    body: { text: "This looks like such a night 😭" },
  },
  {
    id: "dev",
    author: "Dev",
    avatar: "/images/feed-avatars/dev.webp",
    time: "14m",
    body: {
      src: "/audio/feed-preview-voice-dev.wav",
      durationSeconds: 6.065,
      transcript: "Wait, we need a round two. Same people, same snacks, no excuses.",
    },
  },
  {
    id: "maya",
    author: "Maya",
    avatar: "/images/feed-avatars/maya.webp",
    time: "10m",
    body: {
      src: "/audio/feed-preview-voice-maya.wav",
      durationSeconds: 5.445,
      transcript: "Okay, I’m still laughing. Whoever planned this night gets to plan the next one.",
    },
  },
  {
    id: "priya",
    author: "Priya",
    avatar: "/images/feed-avatars/priya.webp",
    time: "5m",
    body: { text: "Someone send this to the group chat." },
  },
];

function CommentRow({ comment, onReply }: { comment: PreviewComment; onReply: () => void }) {
  return (
    <article className="feed-preview-comment-row" data-comment-id={comment.id}>
      <Avatar src={comment.avatar || ""} alt="" size={comment.parentId ? 32 : 42} fallbackText={comment.author} disableRealtime />
      <div className="feed-preview-comment-body">
        <div className="feed-preview-comment-meta">
          <strong>{comment.author}</strong>
          <span>{comment.time}</span>
        </div>
        {"text" in comment.body ? (
          <p className="feed-preview-comment-text">{comment.body.text}</p>
        ) : (
          <FeedPreviewVoiceReply author={comment.author} {...comment.body} />
        )}
        <button type="button" className="feed-preview-comment-reply" aria-label={`Reply to ${comment.author}`} onClick={onReply}>Reply</button>
      </div>
    </article>
  );
}

export function FeedPreviewComments({ viewerAvatar }: { viewerAvatar?: string }) {
  const [comments, setComments] = useState(sampleComments);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<PreviewComment | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const thread = useRef<HTMLOListElement>(null);
  const latestId = useRef<string | null>(null);
  const nextId = useRef(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const voiceUrls = useRef<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [voiceDraft, setVoiceDraft] = useState<{ src: string; durationSeconds: number } | null>(null);
  const [voiceError, setVoiceError] = useState("");

  useEffect(() => () => {
    recorder.current?.stop();
    stream.current?.getTracks().forEach(track => track.stop());
    voiceUrls.current.forEach(url => URL.revokeObjectURL(url));
  }, []);

  async function toggleRecording() {
    if (recording) { recorder.current?.stop(); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setVoiceError("Voice recording is not supported on this device.");
      return;
    }
    try {
      setVoiceError("");
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks.current = [];
      const next = new MediaRecorder(stream.current);
      recorder.current = next;
      next.ondataavailable = event => { if (event.data.size) chunks.current.push(event.data); };
      next.onstop = () => {
        stream.current?.getTracks().forEach(track => track.stop());
        stream.current = null;
        setRecording(false);
        if (!chunks.current.length) return;
        const src = URL.createObjectURL(new Blob(chunks.current, { type: next.mimeType || "audio/webm" }));
        voiceUrls.current.push(src);
        setVoiceDraft({ src, durationSeconds: Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)) });
      };
      startedAt.current = Date.now();
      next.start();
      setRecording(true);
    } catch {
      stream.current?.getTracks().forEach(track => track.stop());
      stream.current = null;
      setVoiceError("Microphone access is needed to record a voice comment.");
    }
  }

  function postVoice() {
    if (!voiceDraft) return;
    const comment: PreviewComment = {
      id: `you-${++nextId.current}`, author: "You", avatar: viewerAvatar, time: "Now",
      body: { ...voiceDraft, transcript: "" },
      parentId: replyTo?.parentId ?? replyTo?.id,
    };
    latestId.current = comment.id;
    setComments(previous => [...previous, comment]);
    setVoiceDraft(null);
    setReplyTo(null);
  }

  useEffect(() => {
    if (!latestId.current) return;
    const row = thread.current?.querySelector(`[data-comment-id="${latestId.current}"]`);
    row?.scrollIntoView?.({ block: "nearest" });
    latestId.current = null;
  }, [comments]);

  function startReply(comment: PreviewComment) {
    setReplyTo(comment);
    input.current?.focus();
  }

  function postComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const comment: PreviewComment = {
      id: `you-${++nextId.current}`,
      author: "You",
      avatar: viewerAvatar,
      time: "Now",
      body: { text },
      parentId: replyTo?.parentId ?? replyTo?.id,
    };
    latestId.current = comment.id;
    setComments((previous) => [...previous, comment]);
    setDraft("");
    setReplyTo(null);
  }

  return (
    <>
      <ol ref={thread} className="feed-preview-comment-thread" role="list" aria-label="Comment thread">
        {comments.filter((comment) => !comment.parentId).map((comment) => {
          const replies = comments.filter((entry) => entry.parentId === comment.id);
          return (
            <li key={comment.id} className="feed-preview-comment-group">
              <CommentRow comment={comment} onReply={() => startReply(comment)} />
              {replies.length > 0 && (
                <ol className="feed-preview-comment-replies" role="list" aria-label={`Replies to ${comment.author}`}>
                  {replies.map((reply) => (
                    <li key={reply.id}><CommentRow comment={reply} onReply={() => startReply(reply)} /></li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
      <footer className="feed-preview-comment-footer">
        {voiceError && <p className="feed-preview-voice-error" role="alert">{voiceError}</p>}
        {replyTo && (
          <div className="feed-preview-comment-target">
            <span>Replying to <strong>{replyTo.author}</strong></span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply"><X size={16} /></button>
          </div>
        )}
        {voiceDraft && <div className="feed-preview-voice-draft"><audio src={voiceDraft.src} controls aria-label="Review voice comment" /><button type="button" aria-label="Discard voice comment" onClick={() => { URL.revokeObjectURL(voiceDraft.src); voiceUrls.current = voiceUrls.current.filter(url => url !== voiceDraft.src); setVoiceDraft(null); }}><Trash2 size={17} /></button><button type="button" aria-label="Post voice comment" onClick={postVoice}><Send size={17} /></button></div>}
        <form className="feed-preview-comment-compose" onSubmit={postComment}>
          {viewerAvatar && <Avatar src={viewerAvatar} alt="" size={38} disableRealtime />}
          <input ref={input} aria-label="Write a comment" placeholder={replyTo ? "Write a reply…" : "Add a comment…"} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button type="button" className={`feed-preview-comment-mic${recording ? " is-recording" : ""}`} aria-label={recording ? "Stop recording voice comment" : "Record voice comment"} aria-pressed={recording} disabled={Boolean(voiceDraft)} onClick={() => void toggleRecording()}>{recording ? <Square size={17} fill="currentColor" /> : <Mic size={20} />}</button>
          <button type="submit" aria-label="Post comment" disabled={!draft.trim()}><Send size={18} /></button>
        </form>
      </footer>
    </>
  );
}
