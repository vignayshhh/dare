"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, Heart, Pause, Play } from "lucide-react";
import { StickmanBody } from "../circles/StickmanBody";
import type { StickmanStatusId } from "@/services/stickmanStatusService";
import type { DareCenterChapter } from "./dareCenterContent";

type SceneLocation = "barber" | "cafe" | "rooftop" | "karaoke" | "diner" | "workout" | "birthday" | "gaming" | "bedroom" | "dressing" | "photobooth";
type Scene = { location: SceneLocation; pose: StickmanStatusId; friend: StickmanStatusId; avatar: string; friendAvatar: string };
const scene = (location: Scene["location"], pose: StickmanStatusId, friend: StickmanStatusId, avatar = "arjun", friendAvatar = "maya"): Scene => ({ location, pose, friend, avatar, friendAvatar });
export const dareCenterScenes: Record<string, Scene> = {
  map: scene("rooftop", "available", "partying"),
  "dare-loop": scene("karaoke", "music", "partying"),
  truth: scene("diner", "eating", "coffee", "maya", "arjun"),
  "play-cards": scene("cafe", "commuting", "coffee"),
  community: scene("workout", "gym", "gym", "dev", "isha"),
  stories: scene("photobooth", "partying", "available", "priya", "isha"),
  "multi-like": scene("barber", "available", "partying", "arjun", "dev"),
  signals: scene("cafe", "available", "coffee", "isha", "maya"),
  messaging: scene("cafe", "coffee", "available", "maya", "priya"),
  circle: scene("rooftop", "partying", "chilling", "dev", "arjun"),
  events: scene("rooftop", "eating", "partying", "isha", "maya"),
  daily: scene("cafe", "coffee", "available", "priya", "dev"),
  birthday: scene("birthday", "partying", "partying", "maya", "isha"),
  games: scene("gaming", "gaming", "gaming", "dev", "arjun"),
  stickmen: scene("dressing", "music", "chilling", "priya", "maya"),
  darren: scene("cafe", "available", "working", "arjun", "isha"),
  "my-day": scene("bedroom", "chilling", "sleeping", "maya", "priya"),
};

export function CinemaBackdrop({ id, eager = false, compact = false }: { id: string; eager?: boolean; compact?: boolean }) {
  const location = (dareCenterScenes[id] || dareCenterScenes.map).location;
  return <div className={`dc-cinema-backdrop ${compact ? "dc-cinema-backdrop--card" : ""}`} data-location={location} aria-hidden="true">
    <Image src={`/images/dare-center/${location}.webp`} alt="" fill sizes={compact ? "(max-width: 600px) 100vw, 340px" : "(max-width: 600px) 100vw, 720px"} priority={eager} />
  </div>;
}

/** Same rig, proportions, props and joint motion as the Chatlist status rail. */
export function DareCenterScene({ chapter }: { chapter: DareCenterChapter }) {
  const [taps, setTaps] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [animate, setAnimate] = useState(true);
  const art = dareCenterScenes[chapter.id] || dareCenterScenes.map;
  const voting = chapter.id === "truth" || chapter.id === "games";
  return <div className={`dc-scene dc-scene--${chapter.id}`}>
    <div className="dc-example-bar"><span>{chapter.preview ? "Interface preview" : "Example · sample friends"}</span>
      <button type="button" className="dc-motion-toggle" aria-label={animate ? "Pause scene" : "Play scene"} onClick={() => setAnimate(!animate)}>{animate ? <Pause size={18} /> : <Play size={18} />}</button>
    </div>
    <p className="dc-example-quote">“{chapter.example}”</p>
    <div className="dc-cast" aria-hidden="true">
      <div className="dc-actor dc-actor-main"><div className="dc-actor-scale"><StickmanBody activityProps label={art.avatar} avatar={`/images/highlights/${art.avatar}.jpg`} statusId={art.pose} color="#f7f7f4" animate={animate} /></div></div>
      <div className="dc-actor dc-actor-friend"><div className="dc-actor-scale"><StickmanBody activityProps label={art.friendAvatar} avatar={`/images/highlights/${art.friendAvatar}.jpg`} statusId={art.friend} color={chapter.accent} animate={animate} /></div></div>
      <svg className="dc-scene-doodle" viewBox="0 0 70 65" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 49C30 56 48 40 49 17M38 23l12-9 9 13M15 12l-2-7M23 15l6-4" /></svg>
    </div>
    {chapter.id === "multi-like" ? <div className="dc-hype">
      <button type="button" className="dc-heart" aria-label="Try a demo like" onClick={() => setTaps(n => Math.min(50, n + 1))}><Heart size={36} fill={taps ? "currentColor" : "none"} strokeWidth={1.8} /></button>
      <div><strong aria-live="polite">{taps ? `${taps} ${taps === 1 ? "tap" : "taps"} of appreciation` : "Tap. Tap. Tap."}</strong><span>Try it. Demo only.</span></div>
    </div> : voting ? <div className="dc-choice-demo">
      <p className="dc-scene-reply">{chapter.reply}</p>
      <div>{(chapter.id === "truth" ? ["Truth", "Lie"] : ["Night drive", "Movie night"]).map(option => <button type="button" key={option} aria-pressed={choice === option} onClick={() => setChoice(option)}>{option}{choice === option && <Check size={17} />}</button>)}</div>
      <p className="dc-demo-feedback" aria-live="polite">{choice ? `${choice} picked. Demo only — no vote sent.` : "Try a choice. Demo only."}</p>
    </div> : <p className="dc-scene-reply">{chapter.reply}</p>}
  </div>;
}
