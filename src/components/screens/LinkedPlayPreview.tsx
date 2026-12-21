"use client";

import { useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { getPlayPreviewOrigin, openPlayPreviewOrigin } from "@/lib/playPreviewOrigins";
import { sourceTime } from "@/lib/cardSource";
import { PromiseTugFigures } from "../circles/PromiseTugFigures";
import { TextCardHeading } from "../ui/TextCardHeading";
import { PreviewTextCardFlip } from "./PreviewTextCardFlip";
import "./linked-play-preview.css";

export const linkedPlaySamples = [
  { id: "local-preview-prediction-rooftop-story", filter: "predictions", category: "Prediction", author: "Arjun", avatar: "/images/feed-avatars/arjun.webp",
    lead: "Maya’s ", highlight: "one more song", ending: " will turn into a rooftop encore.", accent: "#9ce9b4", labels: ["Happens", "Won’t happen"] },
  { id: "local-preview-deal-pani-puri-post", filter: "deals", category: "Deal", author: "Dev", avatar: "/images/feed-avatars/dev.webp",
    lead: "Beat Riya’s ", highlight: "pani puri spot", ending: " and the next round is on me.", accent: "#9fd9f6", labels: ["Deal on", "No deal"] },
] as const;

export function LinkedPlayPreview({ sample, active }: { sample: typeof linkedPlaySamples[number]; active: boolean }) {
  const [side, setSide] = useState<0 | 1 | null>(null);
  const source = getPlayPreviewOrigin(sample.id);
  if (!source) return null;
  const author = { id: "local-preview-" + sample.author.toLowerCase(), name: sample.author + " · preview", avatar: sample.avatar };
  const percent = side === null ? 50 : side === 0 ? 60 : 40;
  const title = `${source.author}’s original ${source.kind}`;
  return <PreviewTextCardFlip cardId={sample.id} author={author} category={sample.category} accent={sample.accent}
    statement={sample.lead + sample.highlight + sample.ending} voteLabelsOverride={[...sample.labels]}
    front={<article className="linked-play-card" data-cinematic-text-preview={sample.category.toLowerCase()} data-preview-origin-card={sample.id} style={{ "--linked-accent": sample.accent, "--cinematic-accent": sample.accent } as CSSProperties}>
      <TextCardHeading author={author} category={sample.category} action="made a" accent={sample.accent} createdAt={source.createdAt} />
      <div className="linked-play-story">
        <div className="linked-play-declaration"><h2>{sample.lead}<em>{sample.highlight}</em>{sample.ending}</h2></div>
        <div className="linked-play-context"><span>Based on a {source.kind}</span></div>
        <button type="button" className="linked-play-source" aria-label={`Open ${title}`} onClick={() => openPlayPreviewOrigin(sample.id)}>
          <img src={source.thumbnail} alt="" /><span><strong>{title}</strong><small>{sourceTime(source.createdAt)} · Preview</small></span><ChevronRight size={19} />
        </button>
      </div>
      <div className="linked-play-voting">
        <div className="play-card-vote-summary">
        <div className="promise-tug-stage">
          <PromiseTugFigures voters={[]} votes={side === null ? {} : { one: "keep", two: "keep", three: "break", four: "break", you: side === 0 ? "keep" : "break" }} reveal={false} active={active} colors={[sample.accent, "#e0c18a"]} />
          <div className="linked-play-rope promise-tug-rope"><i style={{width:percent+"%"}} /></div>
        </div>
        <div className="linked-play-split" aria-live="polite"><b>{percent}%</b><b>{100-percent}%</b></div>
        </div>
        <div className="linked-play-actions">{sample.labels.map((label,i) => <button key={label} type="button" aria-pressed={side === i} onClick={() => setSide(i === 0 ? 0 : 1)}>{label}</button>)}</div>
      </div>
    </article>}
  />;
}
