"use client";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Heart } from "lucide-react";
import { Avatar, isPlaceholderAvatarUrl } from "@/components/ui/Avatar";
import { CircleCrewFigure } from "../CircleCrewFigure";
import type { Circle } from "@/middleware/services/circles.service";
import type { MemberEntry } from "./model";

export type Person = Circle["members"][number];
export const memberColors = ["#b9d4a6", "#e4b5a3", "#a9c6db", "#c9bbdc"];
export function Portrait({ person, large = false }: { person: Person; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <div className={`member-portrait ${large ? "is-large" : ""}`}>
    {!isPlaceholderAvatarUrl(person.avatar) && !failed ? <img src={person.avatar} alt={person.name} onError={() => setFailed(true)} /> : <div className="member-portrait-figure circle-crew-person" aria-label={`${person.name}’s avatar`}><CircleCrewFigure name={person.name} index={0} animate={false}/></div>}
  </div>;
}
export function Face({ person, size = 38 }: { person: Person; size?: number }) {
  return <Avatar src={person.avatar} alt={person.name} fallbackText={person.name[0]} size={size} disableRealtime />;
}
export function MemberSection({ title, caption, action, children }: { title: string; caption?: string; number: string; action?: ReactNode; children: ReactNode }) {
  return <section className="member-section" aria-label={title}>
    <header><div className="member-section-heading"><h2>{title}</h2>{action}</div>{caption && <p>{caption}</p>}</header>
    {children}
  </section>;
}
export function EmptyStory({ title, children }: { title: string; children: ReactNode }) {
  return <div className="member-empty"><svg viewBox="0 0 70 80" aria-hidden="true"><circle cx="35" cy="16" r="10"/><path d="M35 26v25M35 32 15 42M35 32 55 25M35 51 20 73M35 51 51 73"/><path d="m57 8 2-5m4 12 5-1"/></svg><div><h3>{title}</h3><p>{children}</p></div></div>;
}
export function PersonLink({ person, onOpen, caption }: { person: Person; onOpen: (id: string) => void; caption?: string }) {
  return <button type="button" className="member-person-link" onClick={() => onOpen(person.id)}><Face person={person}/><span><strong>{person.name}</strong>{caption && <small>{caption}</small>}</span><ArrowUpRight size={16}/></button>;
}
export function Reaction({ entry, selected, disabled, onReact }: { entry: MemberEntry; selected: boolean; disabled: boolean; onReact: () => void }) {
  return <button type="button" className="member-reaction" aria-label={`${selected ? "Remove appreciation for" : "Appreciate"} ${entry.title}`} aria-pressed={selected} disabled={disabled} onClick={onReact}><Heart size={15} fill={selected ? "currentColor" : "none"}/>{selected ? "Appreciated" : "Appreciate"}</button>;
}
export function dateLabel(value?: string) {
  if (!value) return "";
  const date = new Date(value.length===10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en", { month: "short", year: "numeric", day: "numeric" });
}
