"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { StickmanBody } from "./StickmanBody";
import { useAvatarStore } from "@/stores/avatarStore";
import { useProfileDataStore } from "@/stores/profileDataStore";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import "./promise-tug.css";

type Person = { id: string; name: string; avatar?: string };
type TugSide = "keep" | "break";

const SIDES: TugSide[] = ["keep", "break"];
const previewFaces: Record<string, string> = {
  arjun: "/images/friend-circle-previews/arjun.webp",
  rohan: "/images/friend-circle-previews/rohan.webp",
  mira: "/images/friend-circle-previews/mira.webp",
  tara: "/images/friend-circle-previews/tara.webp",
  aman: "/images/friend-circle-previews/arjun.webp",
  aanya: "/images/friend-circle-previews/tara.webp",
};
/** The original tug stays constant; voters join the side they chose. */
export function PromiseTugFigures({ voters, votes, active = true, colors = ["#facc15", "#b89a57"] }: {
  voters: Person[];
  votes: Record<string, string>;
  reveal: boolean;
  active?: boolean;
  colors?: [string, string];
}) {
  const root = useRef<HTMLDivElement>(null);
  const showcaseMode = useShowcaseMode();
  const savedAvatars = useAvatarStore((state) => state.userAvatars);
  const profiles = useProfileDataStore((state) => state.userProfiles);
  const [running, setRunning] = useState(false);
  const values = Object.values(votes);
  const counts = {
    keep: values.filter((vote) => vote === "keep").length,
    break: values.filter((vote) => vote === "break").length,
  };
  const total = counts.keep + counts.break;
  const split = total > 0 ? Math.round((counts.keep / total) * 100) : 50;

  useEffect(() => {
    const element = root.current;
    if (!element || !active) {
      setRunning(false);
      return;
    }
    let visible = false;
    const update = () => setRunning(visible && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      update();
    }, { threshold: [0, 0.5] });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [active]);

  return (
    <div ref={root} className="promise-tug-figures" data-pulling={running} data-active={active}
      data-split={split} data-left-count={counts.keep}
      data-right-count={counts.break} aria-hidden="true">
      {SIDES.map((side) => {
        const actualPeople = voters.filter((person) => votes[person.id] === side).slice(0, 4).map((person) => {
          const firstName = person.name.trim().split(/\s+/)[0]?.toLowerCase();
          return { ...person, avatar: person.avatar || savedAvatars[person.id] || profiles[person.id]?.avatarUrl || (showcaseMode ? previewFaces[firstName] : undefined) };
        });
        const figures: Array<Person & { base?: boolean }> = [
          { id: `${side}-base`, name: "", avatar: showcaseMode ? side === "keep" ? previewFaces.arjun : previewFaces.mira : undefined, base: true },
          ...actualPeople,
        ];
        return (
          <div key={side} className={`promise-tug-team promise-tug-team--${side}`} data-team-size={figures.length}>
            {figures.map((person, index) => (
              <div className={`promise-tug-person ${person.base ? "promise-tug-person--base" : "promise-tug-person--voter"}`} key={person.id}
                style={{ "--member-index": index } as CSSProperties}>
                <div className="promise-tug-scale">
                  <StickmanBody label={person.name} avatar={person.avatar} statusId="available"
                    color={side === "keep" ? colors[0] : colors[1]} animate={false}
                    compact={Boolean(person.base)} />
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
