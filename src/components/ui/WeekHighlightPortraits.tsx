"use client";

import { useCallback, useState, type CSSProperties } from "react";
import type { WeekHighlight, WeekHighlightPerson } from "@/stores/useWeekHighlightsStore";
import { useUserAvatar } from "@/hooks/useUserAvatar";
import { isPlaceholderAvatarUrl } from "./Avatar";

export function highlightPeople(highlight: WeekHighlight): WeekHighlightPerson[] {
  const { actor, target, targetType } = highlight;
  const isPerson = targetType ? targetType === "person" : Boolean(target.id || target.avatar) && !/^(the )?(circle|crew|everyone|myself|me)$/i.test(target.name);
  const isSelf = actor.id && target.id ? actor.id === target.id : actor.name.trim().toLowerCase() === target.name.trim().toLowerCase();
  return isPerson && !isSelf ? [actor, target] : [actor];
}

type PortraitShape = { key: string; ratio: number };

function Portrait({ person, personKey, onShape }: {
  person: WeekHighlightPerson;
  personKey: string;
  onShape: (shape: PortraitShape) => void;
}) {
  const { avatar } = useUserAvatar(person.id);
  const [failedUrl, setFailedUrl] = useState<string>();
  const [loaded, setLoaded] = useState<{ url: string; ratio: number }>();
  const url = avatar || person.avatar;
  const hasPhoto = Boolean(url && !isPlaceholderAvatarUrl(url) && failedUrl !== url);
  const ready = hasPhoto && loaded?.url === url;
  return <span className="week-portrait-layer" data-ready={ready ? "true" : "false"} data-shape={ready && loaded && loaded.ratio > 1.35 ? "wide" : "portrait"}>
    {ready && <img className="week-portrait-ambient" src={url} alt="" aria-hidden="true" draggable={false} />}
    <span className="week-portrait" style={{ "--portrait-ratio": ready ? loaded?.ratio : 1 } as CSSProperties}>
      {ready && <img className="week-portrait-edge" src={url} alt="" aria-hidden="true" draggable={false} />}
      <span className="week-portrait-frame">
        {hasPhoto ? <img
          className="week-portrait-photo"
          src={url}
          alt={person.name}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            if (!naturalWidth || !naturalHeight || !url) return;
            const ratio = naturalWidth / naturalHeight;
            setLoaded({ url, ratio });
            onShape({ key: personKey, ratio });
          }}
          onError={() => { setFailedUrl(url); onShape({ key: personKey, ratio: 1 }); }}
        /> : <span className="week-portrait-fallback" role="img" aria-label={`${person.name}, profile photo unavailable`}>
            <span>{person.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}</span>
          </span>}
      </span>
    </span>
  </span>;
}

export function WeekHighlightPortraits({ highlight }: { highlight: WeekHighlight }) {
  const people = highlightPeople(highlight);
  const [shapes, setShapes] = useState<Record<string, number>>({});
  const onShape = useCallback(({ key, ratio }: PortraitShape) => {
    setShapes((current) => current[key] === ratio ? current : { ...current, [key]: ratio });
  }, []);
  const keys = people.map((person, index) => `${person.id || person.name}:${person.avatar || ""}:${index}`);
  // Aspect ratio is reliable without face detection or cross-origin pixel reads.
  // Wide images need a stacked composition to retain off-center subjects.
  const wideCount = keys.filter((key) => (shapes[key] || 1) > 1.35).length;
  const layout = people.length === 1 ? "solo" : wideCount === 2 ? "stacked" : wideCount === 1 ? "mixed" : "staggered";
  return <span className={`week-portraits week-portraits--${people.length === 2 ? "duo" : "solo"}`} data-layout={layout}>
    {people.map((person, index) => <Portrait key={keys[index]} personKey={keys[index]} person={person} onShape={onShape} />)}
  </span>;
}
