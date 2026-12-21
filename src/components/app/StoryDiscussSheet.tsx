"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import type { StoryDTO } from "@/middleware/services/story.service";
import "../ui/feed-post-interaction-sheet.css";
import "./story-discuss-sheet.css";

export function StoryDiscussSheet({ story, onClose, onContinue }: { story: StoryDTO; onClose: () => void; onContinue: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector(".feed-fun-sheet")?.getBoundingClientRect();
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return <dialog ref={dialog} className={`feed-fun-dialog story-discuss-dialog ${visible ? "is-visible" : ""}`} aria-label="Discuss story in group chat" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="feed-fun-sheet story-discuss-sheet">
      <div className="feed-fun-handle" aria-hidden="true" />
      <header className="feed-fun-header">
        <div><h2>Bring this to<br />the group chat.</h2><p>Give the Circle something to talk about.</p></div>
        <button type="button" className="feed-fun-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
      </header>
      <div className="feed-fun-source story-discuss-source">
        {story.media.type === "image" && <img src={story.media.url} alt="" />}
        <p><strong>{story.author.displayName}&apos;s story</strong><span>{story.caption || story.storyText?.text || "A moment from your Circle"}</span></p>
      </div>
      <button type="button" className="story-discuss-action" onClick={onContinue}>Discuss in group chat <ArrowUpRight size={19} /></button>
    </div>
  </dialog>;
}
