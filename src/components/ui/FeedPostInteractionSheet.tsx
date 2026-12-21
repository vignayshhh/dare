"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  ChevronDown,
  Handshake,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  PencilLine,
  Sparkles,
  Telescope,
  X,
  Zap,
} from "lucide-react";
import {
  captureSourceThumbnail,
  type CardSourceDraft,
  type SourceCardKind,
} from "@/lib/cardSource";
import type { SourceCardInput } from "./SourceCardPicker";
import "./feed-post-interaction-sheet.css";

type Choice = {
  kind: SourceCardKind;
  label: string;
  icon: typeof Zap;
  color: string;
};

const choices: Choice[] = [
  { kind: "dare", label: "Start a Dare", icon: Zap, color: "#ff6969" },
  { kind: "prediction", label: "Make a Prediction", icon: Telescope, color: "#51caff" },
  { kind: "truth", label: "Ask a Truth", icon: MessageCircle, color: "#ff8bb3" },
  { kind: "rumour", label: "Start a Rumour", icon: MessageSquare, color: "#f876a5" },
];

const moreChoices: Choice[] = [
  { kind: "deal", label: "Make a Deal", icon: Handshake, color: "#ffd36a" },
  { kind: "promise", label: "Make a Promise", icon: Sparkles, color: "#be9aff" },
  { kind: "custom", label: "Make Your Own", icon: PencilLine, color: "#f4e273" },
];

export interface FeedPostInteractionSheetProps {
  input: SourceCardInput;
  previewMode?: boolean;
  onClose: () => void;
  onSelect: (kind: SourceCardKind, source: CardSourceDraft) => void;
}

export function FeedPostInteractionSheet({ input, previewMode = false, onClose, onSelect }: FeedPostInteractionSheetProps) {
  const sourceLabel = input.source.kind === "story" ? "story" : "post";
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef(true);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);

  useEffect(() => {
    active.current = true;
    dialog.current?.showModal();
    // Commit the off-screen position before starting the transition.
    dialog.current?.querySelector(".feed-fun-sheet")?.getBoundingClientRect();
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => {
      active.current = false;
      cancelAnimationFrame(frame);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  const choose = async (kind: SourceCardKind) => {
    if (busy || closing) return;
    setBusy(true);
    const thumbnail = !previewMode && input.mediaUrl
      ? await captureSourceThumbnail(input.mediaUrl, input.mediaType || "image")
      : undefined;
    if (active.current) onSelect(kind, { ...input.source, thumbnail });
  };

  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (!visible || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    setClosing(true);
    setVisible(false);
    closeTimer.current = setTimeout(onClose, 230);
  };

  const renderChoice = ({ kind, label, icon: Icon, color }: Choice) => (
    <button
      key={kind}
      type="button"
      className={`feed-fun-tile feed-fun-tile--${kind}`}
      style={{ "--feed-fun-color": color } as React.CSSProperties}
      disabled={busy || closing}
      onClick={() => void choose(kind)}
    >
      <span className="feed-fun-icon"><Icon size={25} strokeWidth={1.9} /></span>
      <strong>{label}</strong>
      <ArrowUpRight className="feed-fun-tile-arrow" size={16} strokeWidth={1.8} />
    </button>
  );

  if (typeof document === "undefined") return null;
  return createPortal(
    <dialog
      ref={dialog}
      className={`feed-fun-dialog${visible ? " is-visible" : ""}${closing ? " is-closing" : ""}`}
      aria-labelledby="feed-fun-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <section className="feed-fun-sheet">
        <div className="feed-fun-handle" aria-hidden="true" />
        <header className="feed-fun-header">
          <div>
            <h2 id="feed-fun-title">Start something fun<br /><span>based on this {sourceLabel}.</span></h2>
          </div>
          <button type="button" className="feed-fun-close" aria-label="Close interaction choices" onClick={close}><X size={21} /></button>
        </header>
        {(input.caption?.trim() || (input.mediaType !== "video" && input.mediaUrl)) && (
          <div className="feed-fun-source">
            {input.mediaType !== "video" && input.mediaUrl && <img src={input.mediaUrl} alt="" loading="eager" decoding="async" />}
            <p>{input.caption?.trim() || "No caption"}</p>
          </div>
        )}
        <div className="feed-fun-grid">{choices.map(renderChoice)}</div>
        <button
          type="button"
          className="feed-fun-more"
          aria-expanded={moreOpen}
          aria-controls="feed-fun-more-choices"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <MoreHorizontal size={19} aria-hidden="true" />
          <span>More</span>
          <ChevronDown className={moreOpen ? "is-open" : ""} size={17} aria-hidden="true" />
        </button>
        <div className={`feed-fun-grid feed-fun-grid--more${moreOpen ? "" : " is-collapsed"}`} id="feed-fun-more-choices" aria-hidden={!moreOpen}>
          {moreChoices.map(renderChoice)}
        </div>
        <p className="feed-fun-footer" role="status">{previewMode ? "Nothing will be posted." : busy ? `Keeping the ${sourceLabel} attached…` : `The original ${sourceLabel} stays attached to your card.`}</p>
      </section>
    </dialog>,
    document.body,
  );
}
