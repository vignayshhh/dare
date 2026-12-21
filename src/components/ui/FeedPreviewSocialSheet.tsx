"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { FeedLikeRanking, type FeedLikeRankingEntry } from "./FeedLikeRanking";
import { FeedPreviewComments } from "./FeedPreviewComments";
import "./feed-preview-social-sheet.css";

export type FeedPreviewSocialKind = "likes" | "comments" | "share";

const samplePeople = ["Maya", "Riya", "Dev", "Karan", "Priya", "Vignesh"];

export function FeedPreviewSocialSheet({
  kind,
  author,
  image,
  viewerAvatar,
  likeEntries = [],
  onClose,
}: {
  kind: FeedPreviewSocialKind;
  author: string;
  image: string;
  viewerAvatar?: string;
  likeEntries?: readonly FeedLikeRankingEntry[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sentTo, setSentTo] = useState<string[]>([]);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <dialog
      ref={dialog}
      className="feed-preview-social-dialog"
      aria-label={`${kind === "share" ? "Share" : kind === "likes" ? "Likes" : "Comments"} for ${author}'s post`}
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className="feed-preview-social-sheet" data-kind={kind}>
        <div className="feed-preview-social-handle" aria-hidden="true" />
        <header className="feed-preview-social-header">
          <div className={kind === "comments" ? "feed-preview-comment-heading" : undefined}>
            <h2>{kind === "share" ? "Send to" : kind === "likes" ? "Likes" : "Comments"}</h2>
            <p>{kind === "likes" ? "Most taps first" : kind === "comments" ? `${author}’s post · Sample` : `${author}'s moment`}</p>
          </div>
          {kind === "comments" && image && <img className="feed-preview-comment-thumbnail" src={image} alt="" />}
          <button type="button" className="feed-preview-social-close" aria-label="Close sheet" onClick={onClose}><X size={21} /></button>
        </header>
        {kind === "share" && <div className="feed-preview-social-source"><img src={image} alt="" /><span>{author}'s post</span></div>}
        {kind === "likes" && (
          <div className="feed-preview-social-list feed-preview-social-likes">
            <FeedLikeRanking entries={likeEntries} />
          </div>
        )}
        {kind === "comments" && <FeedPreviewComments viewerAvatar={viewerAvatar} />}
        {kind === "share" && (
          <div className="feed-preview-social-list">
            {samplePeople.slice(1, 5).map((person) => (
              <div className="feed-preview-social-person" key={person}>
                <span className="feed-preview-social-avatar" aria-hidden="true">{person[0]}</span>
                <span className="feed-preview-social-name">{person}</span>
                <button type="button" className="feed-preview-social-send" onClick={() => setSentTo((current) => current.includes(person) ? current : [...current, person])} disabled={sentTo.includes(person)}>
                  {sentTo.includes(person) ? <><Check size={15} /> Sent</> : "Send"}
                </button>
              </div>
            ))}
          </div>
        )}
        {kind !== "comments" && <p className="feed-preview-social-note">Sample post · Preview only</p>}
      </section>
    </dialog>,
    document.body,
  );
}
