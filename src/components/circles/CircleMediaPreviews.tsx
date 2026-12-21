import "./circle-media-previews.css";
import { CircleSceneReel } from "./CircleSceneReel";

type PreviewDate = { month: string; day: string; weekday: string };

function inDays(offset: number): PreviewDate {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return {
    month: date.toLocaleDateString(undefined, { month: "short" }).toUpperCase(),
    day: String(date.getDate()).padStart(2, "0"),
    weekday: date.toLocaleDateString(undefined, { weekday: "long" }),
  };
}

function PortraitBlend({ second = "/images/friend-circle-previews/mira.webp" }: { second?: string }) {
  return <span className="circle-media-preview-portraits" aria-hidden="true">
    <img src="/images/friend-circle-previews/rohan.webp" alt="" />
    <img src={second} alt="" />
  </span>;
}

export function PreviewActivityCards({ onOpen }: { onOpen?: (id: string) => void }) {
  return <div className="circle-v2-preview-block circle-media-preview-block">
    <CircleSceneReel label="Sample Circle activity cards">
      <PreviewActivityItems onOpen={onOpen} />
    </CircleSceneReel>
  </div>;
}

export function PreviewActivityItems({ onOpen }: { onOpen?: (id: string) => void }) {
  return <>
      <button type="button" className="circle-media-preview-card" onClick={() => onOpen?.("game-night")}>
        <img className="circle-media-preview-photo" src="/images/friend-circle-previews/happening-game-night.webp" alt="" />
        <span className="circle-media-preview-shade" />
        <span className="circle-media-preview-top"><span className="circle-media-preview-kind circle-media-preview-kind-post">Preview · From the feed</span><span>2h</span></span>
        <span className="circle-media-preview-bottom">
          <span className="circle-media-preview-people"><img src="/images/friend-circle-previews/mira.webp" alt="" /> Mira shared a moment</span>
          <strong>Last night was a movie.</strong>
        </span>
      </button>
      <button type="button" className="circle-media-preview-card circle-media-preview-play" onClick={() => onOpen?.("train-prediction")}>
        <PortraitBlend />
        <span className="circle-media-preview-shade" />
        <span className="circle-media-preview-top"><span className="circle-media-preview-kind circle-media-preview-kind-prediction">Preview · Prediction</span><span>5h</span></span>
        <span className="circle-media-preview-bottom">
          <span className="circle-media-preview-people"><img src="/images/friend-circle-previews/rohan.webp" alt="" /><span className="circle-media-preview-between">↔</span><img src="/images/friend-circle-previews/mira.webp" alt="" /> Rohan + Mira</span>
          <strong>Will Mira actually make the train?</strong>
        </span>
      </button>
      <button type="button" className="circle-media-preview-card circle-media-preview-play" onClick={() => onOpen?.("midnight-dare")}>
        <PortraitBlend second="/images/friend-circle-previews/arjun.webp" />
        <span className="circle-media-preview-shade" />
        <span className="circle-media-preview-top"><span className="circle-media-preview-kind circle-media-preview-kind-dare">Preview · Dare</span><span>1d</span></span>
        <span className="circle-media-preview-bottom"><span className="circle-media-preview-people">Arjun + Rohan</span><strong>One midnight dare. Two people still awake.</strong></span>
      </button>
  </>;
}

export function PreviewUpcomingCards() {
  const event = inDays(3);
  const prediction = inDays(5);
  return <div className="circle-v2-preview-block circle-media-preview-block">
    <CircleSceneReel label="Sample Circle plans and deadlines">
      <div className="circle-media-preview-card circle-media-preview-upcoming">
        <img className="circle-media-preview-photo" src="/images/friend-circle-previews/upcoming-rooftop.webp" alt="" />
        <span className="circle-media-preview-shade" />
        <span className="circle-media-preview-date"><small>{event.month}</small><strong>{event.day}</strong></span>
        <span className="circle-media-preview-bottom"><span className="circle-media-preview-kind circle-media-preview-kind-post">Circle event</span><strong>Rooftop after dark</strong><small>{event.weekday} · 8 PM · 6 going</small></span>
      </div>
      <div className="circle-media-preview-card circle-media-preview-upcoming circle-media-preview-play">
        <PortraitBlend />
        <span className="circle-media-preview-shade" />
        <span className="circle-media-preview-date circle-media-preview-date-blue"><small>{prediction.month}</small><strong>{prediction.day}</strong></span>
        <span className="circle-media-preview-bottom"><span className="circle-media-preview-kind circle-media-preview-kind-prediction">Prediction closes</span><strong>Will Mira make the train?</strong><small>{prediction.weekday} · 9 PM · Rohan + Mira</small></span>
      </div>
    </CircleSceneReel>
  </div>;
}

export function PreviewCompactUpcoming({ onOpen }: { onOpen?: (id: string) => void }) {
  const event = inDays(3);
  const prediction = inDays(5);
  return <div className="circle-v2-compact-upcoming-grid">
    <button type="button" className="circle-v2-compact-upcoming-card" onClick={() => onOpen?.("rooftop-event")}>
      <img src="/images/friend-circle-previews/upcoming-rooftop.webp" alt="" />
      <span className="circle-v2-compact-upcoming-shade" />
      <span className="circle-v2-compact-upcoming-date">{event.month} {event.day}</span>
      <span className="circle-v2-compact-upcoming-copy"><small>Circle event</small><strong>Rooftop after dark</strong></span>
    </button>
    <button type="button" className="circle-v2-compact-upcoming-card" onClick={() => onOpen?.("train-prediction")}>
      <span className="circle-media-preview-portraits"><img src="/images/friend-circle-previews/rohan.webp" alt=""/><img src="/images/friend-circle-previews/mira.webp" alt=""/></span>
      <span className="circle-v2-compact-upcoming-shade" />
      <span className="circle-v2-compact-upcoming-date">{prediction.month} {prediction.day}</span>
      <span className="circle-v2-compact-upcoming-copy"><small>Prediction closes</small><strong>Will Mira make the train?</strong></span>
    </button>
  </div>;
}
