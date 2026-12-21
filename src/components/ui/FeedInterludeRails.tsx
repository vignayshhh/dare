"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, X } from "lucide-react";
import "./feed-interlude-rails.css";

export type FeedDareRailItem = {
  id: string;
  title: string;
  accentText?: string;
  mediaUrl?: string;
  challenger: string;
  receiver: string;
  preview?: boolean;
  onOpen?: () => void;
};

export type FeedPlayRailItem = {
  id: string;
  kind: "prediction" | "deal" | "rumour" | "truth" | "promise" | "custom";
  title: string;
  accentText?: string;
  actor: string;
  mediaUrl?: string;
  kicker?: string;
  preview?: boolean;
  onOpen?: () => void;
};

const previewDares: FeedDareRailItem[] = [
  { id: "sample-birthday-speech", title: "Give the birthday speech", accentText: "with a fake accent.", mediaUrl: "/images/circle/night-friends.webp", challenger: "Priya", receiver: "Vignesh", preview: true },
  { id: "sample-quiet-exit", title: "Leave without saying", accentText: "goodbye.", mediaUrl: "/images/events/during-dance.jpg", challenger: "Aarav", receiver: "Maya", preview: true },
  { id: "sample-first-dance", title: "Start the first dance", accentText: "before the DJ does.", mediaUrl: "/images/events/during-party.jpg", challenger: "Riya", receiver: "Dev", preview: true },
];

const previewPlay: FeedPlayRailItem[] = [
  { id: "sample-confess", kind: "prediction", title: "Will Arjun actually", accentText: "confess?", actor: "Maya", kicker: "Closes tonight", preview: true },
  { id: "sample-toast", kind: "deal", title: "Late arrival =", accentText: "first toast.", actor: "Riya & Kabir", mediaUrl: "/images/circle/rooftop-plans.webp", kicker: "The Circle made a deal", preview: true },
  { id: "sample-rooftop-rumour", kind: "rumour", title: "Secret rooftop", accentText: "party soon?", actor: "Priya", kicker: "The Circle is guessing", preview: true },
  { id: "sample-goa-promise", kind: "promise", title: "I will finally book", accentText: "our Goa tickets.", actor: "Dev", kicker: "Promise open", preview: true },
];

const accents: Record<FeedPlayRailItem["kind"], string> = {
  prediction: "#c9a9e7", deal: "#d9b473", rumour: "#de92ae",
  truth: "#e87970", promise: "#b9a5df", custom: "#d9b473",
};

const portraitByName: Record<string, string> = {
  priya: "/images/feed-avatars/priya.webp", maya: "/images/feed-avatars/maya.webp",
  riya: "/images/feed-avatars/riya.webp", kabir: "/images/feed-avatars/kabir.webp",
  isha: "/images/feed-avatars/isha.webp", dev: "/images/feed-avatars/dev.webp",
  arjun: "/images/feed-avatars/arjun.webp", leo: "/images/feed-avatars/leo.webp",
};

function StickmanPortrait({ name, tone = "play" }: { name: string; tone?: "play" | "dare" }) {
  const firstName = name.trim().split(/[\s&]+/)[0]?.toLowerCase() || "";
  const portrait = portraitByName[firstName];
  return <span className={`feed-interlude-figure feed-interlude-figure--${tone}`} aria-hidden="true">
    <span className="feed-interlude-figure-head">{portrait ? <img src={portrait} alt="" /> : <span>{name.trim().charAt(0).toUpperCase()}</span>}</span>
    <svg className="feed-interlude-figure-body" viewBox="0 0 105 100" fill="none" aria-hidden="true">
      <path d="M53 3v38M53 17C34 19 18 11 9 4M53 20c18 4 34-2 42-13M53 41 33 91M53 41l27 50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 4c-3 2-6 2-8 0M95 7c3 2 6 2 8-1" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
    <span className="feed-interlude-figure-spark">✳</span>
  </span>;
}

function splitTitle(title: string, accentText?: string) {
  if (accentText) return [title, accentText] as const;
  const words = title.trim().split(/\s+/);
  if (words.length < 4) return [title, ""] as const;
  return [words.slice(0, -2).join(" "), words.slice(-2).join(" ")] as const;
}

function PreviewSheet({
  card, kind, onClose, onExploreAll,
}: {
  card: FeedDareRailItem | FeedPlayRailItem;
  kind: "dare" | "play";
  onClose: () => void;
  onExploreAll: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const [lead, accent] = splitTitle(card.title, card.accentText);
  return (
    <dialog ref={dialog} className="feed-interlude-dialog" aria-label={`Preview ${kind} card`} onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="feed-interlude-sheet">
        <div className="feed-interlude-handle" aria-hidden="true" />
        <button type="button" className="feed-interlude-close" aria-label="Close preview" onClick={onClose}><X size={20} /></button>
        <div className={`feed-interlude-sheet-art feed-interlude-sheet-art--${kind}`}>
          <span className="feed-interlude-sheet-label">PREVIEW · {kind === "dare" ? "DARE" : (card as FeedPlayRailItem).kind.toUpperCase()}</span>
          <h2>{lead} <em>{accent}</em></h2>
          <StickmanPortrait name={kind === "dare" ? (card as FeedDareRailItem).receiver : (card as FeedPlayRailItem).actor} tone={kind} />
        </div>
        <p className="feed-interlude-sheet-copy">A glimpse of what your Circle can make together.</p>
        <button type="button" className="feed-interlude-sheet-action" onClick={() => { onClose(); onExploreAll(); }}>
          Explore {kind === "dare" ? "Dares" : "Play"} <ArrowUpRight size={19} />
        </button>
      </div>
    </dialog>
  );
}

function RailHeader({ title, subtitle, onExploreAll }: { title: string; subtitle?: string; onExploreAll: () => void }) {
  return <div className="feed-interlude-header">
    <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
    <button type="button" onClick={onExploreAll}>See all <ArrowUpRight size={17} /></button>
  </div>;
}

export function FeedDaresCarousel({ items, onExploreAll }: { items: FeedDareRailItem[]; onExploreAll: () => void }) {
  const [preview, setPreview] = useState<FeedDareRailItem | null>(null);
  const cards = [...previewDares, ...items];
  return <section className="feed-interlude feed-interlude--dares" aria-label="Dares in your Circle">
    <RailHeader title="Dares in your Circle" onExploreAll={onExploreAll} />
    <div className="feed-interlude-track" aria-label="Swipe through dares">
      {cards.slice(0, 9).map((card) => {
        const [lead, accent] = splitTitle(card.title, card.accentText);
        return <button key={card.id} type="button" data-preview={card.preview ? "true" : undefined} className={`feed-interlude-dare ${card.mediaUrl ? "has-photo" : ""}`} onClick={() => card.preview ? setPreview(card) : card.onOpen?.()} aria-label={`Open dare: ${lead} ${accent}`}>
          <span className="feed-interlude-dare-kind">DARE <i>·</i> FROM YOUR CIRCLE</span>
          <strong>{lead}{accent && <><br /><em>{accent}</em></>}</strong>
          <span className="feed-interlude-dare-footer"><span>{card.challenger} dared {card.receiver}</span><ArrowUpRight size={17} /></span>
          <StickmanPortrait name={card.receiver} tone="dare" />
        </button>;
      })}
    </div>
    {preview && <PreviewSheet card={preview} kind="dare" onClose={() => setPreview(null)} onExploreAll={onExploreAll} />}
  </section>;
}

export function FeedPlayCarousel({ items, onExploreAll }: { items: FeedPlayRailItem[]; onExploreAll: () => void }) {
  const [preview, setPreview] = useState<FeedPlayRailItem | null>(null);
  const cards = [...previewPlay, ...items];
  return <section className="feed-interlude feed-interlude--play" aria-label="The plot thickens">
    <RailHeader title="The plot thickens" subtitle="Predictions, deals & more" onExploreAll={onExploreAll} />
    <div className="feed-interlude-track" aria-label="Swipe through Play cards">
      {cards.slice(0, 10).map((card) => {
        const [lead, accent] = splitTitle(card.title, card.accentText);
        const style = { "--interlude-accent": accents[card.kind] } as CSSProperties;
        return <button key={card.id} type="button" data-preview={card.preview ? "true" : undefined} className={`feed-interlude-play-card ${card.mediaUrl ? "has-photo" : ""}`} style={style} onClick={() => card.preview ? setPreview(card) : card.onOpen?.()} aria-label={`Open ${card.kind}: ${lead} ${accent}`}>
          <span className="feed-interlude-play-kind">{card.kind.toUpperCase()} <i>·</i> FROM YOUR CIRCLE</span>
          <strong>{lead} {accent && <em>{accent}</em>}</strong>
          <span className="feed-interlude-play-kicker">{card.kicker || `With ${card.actor}`} <ArrowUpRight size={16} /></span>
          <StickmanPortrait name={card.actor} />
        </button>;
      })}
    </div>
    {preview && <PreviewSheet card={preview} kind="play" onClose={() => setPreview(null)} onExploreAll={onExploreAll} />}
  </section>;
}
