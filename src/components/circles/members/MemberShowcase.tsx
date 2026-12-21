"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import type { Circle } from "@/middleware/services/circles.service";
import { CircleCrewFigure } from "../CircleCrewFigure";
import { Portrait } from "./MemberPrimitives";
import "./members.css";

type Person = Circle["members"][number];
export type GroupShowcaseSlide = { name: string; caption: string; image?: string; avatar?: string; fallback: ReactNode; onOpen: () => void };

export function MemberShowcase({ members, roleFor, onOpen, groupSlide }: {
  members: Person[];
  roleFor: (id: string) => string | undefined;
  onOpen: (id: string) => void;
  groupSlide?: GroupShowcaseSlide;
}) {
  const [featured, setFeatured] = useState(0);
  const [playing, setPlaying] = useState(false);
  const total = members.length + (groupSlide ? 1 : 0);
  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
  }, []);
  useEffect(() => {
    if (!playing || total < 2) return;
    const timer = window.setInterval(() => setFeatured(index => (index + 1) % total), 5200);
    return () => window.clearInterval(timer);
  }, [playing, total]);
  useEffect(() => { setFeatured(index => Math.min(index, Math.max(0, total - 1))); }, [total]);
  const showingGroup = Boolean(groupSlide && featured === 0);
  const star = members[featured - (groupSlide ? 1 : 0)];
  if (!showingGroup && !star) return null;
  const next = (direction: number) => setFeatured(index => (index + direction + total) % total);
  return <section className="members-showcase" aria-label="Featured members" onTouchStart={event => { (event.currentTarget as HTMLElement).dataset.touchX = String(event.touches[0]?.clientX ?? 0); }} onTouchEnd={event => {
    const start = Number((event.currentTarget as HTMLElement).dataset.touchX);
    const distance = (event.changedTouches[0]?.clientX ?? start) - start;
    if (Math.abs(distance) > 45) next(distance < 0 ? 1 : -1);
  }}>
    <div className={`members-showcase-stage${showingGroup ? " is-group-slide" : ""}`} key={showingGroup ? "group" : star!.id}>
      {showingGroup ? <div className="member-portrait members-group-portrait">{groupSlide!.image ? <img src={groupSlide!.image} alt={`${groupSlide!.name} together`}/> : groupSlide!.fallback}</div> : <Portrait person={star!}/>}
      {showingGroup && groupSlide!.avatar && <span className="members-showcase-group-avatar">{/^(https?:\/\/|data:image\/|\/)/.test(groupSlide!.avatar) ? <img src={groupSlide!.avatar} alt=""/> : groupSlide!.avatar}</span>}
      <span className="members-showcase-count">{String(featured + 1).padStart(2,"0")} / {String(total).padStart(2,"0")}</span>
      {total > 1 && <button className="members-showcase-pause" type="button" onClick={() => setPlaying(value => !value)} aria-label={playing ? "Pause member showcase" : "Play member showcase"}>{playing ? <Pause size={20} fill="currentColor"/> : <Play size={20} fill="currentColor"/>}</button>}
      <div className="members-showcase-title"><strong>{showingGroup ? groupSlide!.name : star!.name}</strong><span>{showingGroup ? groupSlide!.caption : roleFor(star!.id) || "A story in the making"}</span></div>
      <div className="members-showcase-progress" aria-label={`Slide ${featured + 1} of ${total}`}>{Array.from({length:total},(_,index) => <button key={index} className={index === featured ? "is-current" : ""} onClick={() => setFeatured(index)} aria-label={groupSlide && index === 0 ? `Show ${groupSlide.name}` : `Show ${members[index - (groupSlide ? 1 : 0)].name}`} aria-current={index === featured ? "true" : undefined}><span key={`${index}:${featured}:${playing}`} className={index === featured && playing ? "is-playing" : ""}/></button>)}</div>
    </div>
    <div className="members-showcase-cast">{groupSlide && <button className={`members-cast-person members-cast-group ${showingGroup ? "is-current" : ""}`} onClick={() => setFeatured(0)} aria-label={`Feature ${groupSlide.name}`} aria-pressed={showingGroup}><span className="members-cast-group-image">{groupSlide.image ? <img src={groupSlide.image} alt=""/> : groupSlide.avatar?.slice(0,1) || "★"}</span><strong>Us</strong></button>}{members.map((member,index) => <button key={member.id} className={`members-cast-person ${index + (groupSlide ? 1 : 0) === featured ? "is-current" : ""}`} onClick={() => setFeatured(index + (groupSlide ? 1 : 0))} aria-label={`Feature ${member.name}`} aria-pressed={index + (groupSlide ? 1 : 0) === featured}><CircleCrewFigure name={member.name} avatar={member.avatar} index={index}/><strong>{member.name}</strong></button>)}</div>
    <button className="members-showcase-open" onClick={() => showingGroup ? groupSlide!.onOpen() : onOpen(star!.id)}>{showingGroup ? "Meet the gang" : `Visit ${star!.name}`}<ArrowUpRight size={19}/></button>
  </section>;
}
