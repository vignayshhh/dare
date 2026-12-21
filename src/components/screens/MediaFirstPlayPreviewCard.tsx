"use client";

import { useState } from "react";
import { PromiseTugFigures } from "../circles/PromiseTugFigures";
import "./media-first-play-preview.css";

export type MediaFirstPlayPreviewKind =
  | "prediction"
  | "promise"
  | "deal"
  | "rumour"
  | "custom"
  | "truth";

export type MediaFirstPlayPreviewConfig = {
  kind: MediaFirstPlayPreviewKind;
  author: string;
  action: string;
  statement: string;
  image: string;
  avatar: string;
  accent: string;
  secondary: string;
  positive: string;
  negative: string;
};

export const MEDIA_FIRST_PLAY_PREVIEWS: readonly MediaFirstPlayPreviewConfig[] = [
  {
    kind: "prediction",
    author: "Maya · preview",
    action: "made a Prediction based on a story",
    statement: "The rooftop plan actually happens.",
    image: "/images/circle/rooftop-plans.webp",
    avatar: "/images/highlights/maya.jpg",
    accent: "#4ade80",
    secondary: "#315e42",
    positive: "HAPPENS",
    negative: "WON'T HAPPEN",
  },
  {
    kind: "promise",
    author: "Mira · preview",
    action: "made a Promise based on a post",
    statement: "I will finally book our Goa tickets.",
    image: "/images/dare-previews/karaoke.png",
    avatar: "/images/highlights/priya.jpg",
    accent: "#c4b5fd",
    secondary: "#7c6f91",
    positive: "WILL KEEP",
    negative: "WILL BREAK",
  },
  {
    kind: "deal",
    author: "Dev · preview",
    action: "made a Deal with the crew",
    statement: "I find the best midnight snack spot tonight.",
    image: "/images/dare-previews/midnight-snack.png",
    avatar: "/images/highlights/dev.jpg",
    accent: "#7dd3fc",
    secondary: "#bae6fd",
    positive: "WILL HAPPEN",
    negative: "WON'T HAPPEN",
  },
  {
    kind: "rumour",
    author: "Isha · preview",
    action: "started a Rumour from the group chat",
    statement: "Someone planned a rooftop reunion in secret.",
    image: "/images/events/during-party.jpg",
    avatar: "/images/highlights/isha.jpg",
    accent: "#fb7185",
    secondary: "#fecdd3",
    positive: "BELIEVE IT",
    negative: "CALL CAP",
  },
  {
    kind: "custom",
    author: "Aanya · preview",
    action: "made a Custom vote after the party",
    statement: "Who owned the dance floor tonight?",
    image: "/images/events/during-dance.jpg",
    avatar: "/images/highlights/leo.jpg",
    accent: "#facc15",
    secondary: "#8c7430",
    positive: "MAYA",
    negative: "THE WHOLE CREW",
  },
  {
    kind: "truth",
    author: "Priya · preview",
    action: "answered a Truth based on a post",
    statement: "I was the one who changed the plan.",
    image: "/images/events/after-group.jpg",
    avatar: "/images/highlights/priya.jpg",
    accent: "#86efac",
    secondary: "#e5e7eb",
    positive: "TRUTH",
    negative: "LIE",
  },
] as const;

export function MediaFirstPlayPreviewCard({ config }: { config: MediaFirstPlayPreviewConfig }) {
  const [selected, setSelected] = useState<"positive" | "negative" | null>(null);
  const positivePercent = selected === "positive" ? 68 : selected === "negative" ? 32 : 50;
  return (
    <article
      className="media-first-play-card"
      data-preview-kind={config.kind}
      style={{
        "--play-accent": config.accent,
        "--play-secondary": config.secondary,
      } as React.CSSProperties}
    >
      <img className="media-first-play-photo" src={config.image} alt="" />
      <span className="media-first-play-fade" aria-hidden="true" />

      <header className="media-first-play-heading">
        <img className="media-first-play-avatar" src={config.avatar} alt={config.author.split(" ")[0]} />
        <span className="media-first-play-byline">
          <strong>{config.author}</strong>
        </span>
        <button type="button" aria-label="Card options">•••</button>
      </header>

      <section className="media-first-play-copy">
        <h2>{config.statement}</h2>
      </section>

      <div className="media-first-play-controls">
        <div className="media-first-play-glass">
          <div className="promise-tug-stage">
            <PromiseTugFigures
              voters={[]}
              votes={{}}
              reveal={false}
              active
              colors={[config.accent, config.secondary]}
            />
            <div className="promise-tug-rope media-first-play-rope">
              <div style={{ flexGrow: positivePercent }} />
              <div style={{ flexGrow: 100 - positivePercent }} />
            </div>
          </div>
          <div className="media-first-play-percentages">
            <strong>{positivePercent}%</strong>
            <strong>{100 - positivePercent}%</strong>
          </div>
        </div>
        <div className="media-first-play-actions">
          <button type="button" aria-pressed={selected === "positive"} onClick={() => setSelected(selected === "positive" ? null : "positive")}>{config.positive}</button>
          <button type="button" aria-pressed={selected === "negative"} onClick={() => setSelected(selected === "negative" ? null : "negative")}>{config.negative}</button>
        </div>
      </div>
    </article>
  );
}
