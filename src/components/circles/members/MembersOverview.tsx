"use client";
import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import type { Circle } from "@/middleware/services/circles.service";
import type { MembersModel } from "@/hooks/useCircleMembers";
import { profileFor } from "./model";
import { EmptyStory, MemberSection, memberColors, Portrait } from "./MemberPrimitives";
import { MemberShowcase } from "./MemberShowcase";
import type { EditorRequest } from "./MemberEditor";

export function MembersOverview({ circle, userId, model, onOpen, onEdit, run, busy }: {
  circle: Circle; userId: string; model: MembersModel; onOpen: (id: string) => void;
  onEdit: (request: EditorRequest) => void; run: (task: () => Promise<unknown>, message?: string) => void; busy: boolean;
}) {
  const [query, setQuery] = useState("");
  const connections = model.entries.filter(e => e.kind === "relationship" && e.status === "confirmed");
  const people = circle.members.filter(m => `${m.name} ${profileFor(model.entries,m.id)?.title || ""}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <MemberShowcase members={circle.members} roleFor={id => profileFor(model.entries, id)?.title} onOpen={onOpen}/>
    <MemberSection number="01" title="Meet the gang" caption="You know their name. Discover their story." action={<span className="member-count">{circle.members.length.toString().padStart(2,"0")}</span>}>
      {circle.members.length>6 && <label className="members-search">Find your people<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Name or nickname" type="search" /></label>}
      <div className="members-grid">{people.map((person,i) => {
        const profile = profileFor(model.entries,person.id);
        return <button type="button" className="member-character" key={person.id} onClick={() => onOpen(person.id)} style={{ "--member-accent": memberColors[i%4] } as CSSProperties} aria-label={`Meet ${person.name}`}>
          <div className="member-character-image"><Portrait person={person}/><span className="member-character-number">{(i+1).toString().padStart(2,"0")}</span><span className="member-character-arrow"><ArrowUpRight size={20}/></span></div>
          <div className="member-character-copy"><h3>{person.name}{person.id===userId && <small>you</small>}</h3><span className="member-nickname">{profile?.title || "A story in the making"}</span></div>
        </button>;
      })}</div>
      {!people.length && <p className="members-note">No one matches that name. Try another.</p>}
    </MemberSection>
    <MemberSection number="03" title="Some duos just make sense" caption="The connections that make this circle theirs.">
      {connections.length ? <div className="members-duos">{connections.slice(0,1).map(e => { const first=circle.members.find(m=>m.id===e.author_id),second=circle.members.find(m=>m.id===e.subject_id); return first && second ? <article key={e.id}>
        <span className="members-duo-label">{e.title}</span>
        <div className="members-duo-portraits"><button aria-label={`Open ${first.name}'s story`} onClick={()=>onOpen(first.id)}><Portrait person={first}/><span>{first.name}<ArrowUpRight size={18}/></span></button><span className="members-ampersand">&</span><button aria-label={`Open ${second.name}'s story`} onClick={()=>onOpen(second.id)}><Portrait person={second}/><span>{second.name}<ArrowUpRight size={18}/></span></button></div>
        {e.body && <p>{e.body}</p>}<small><Check size={14}/>Confirmed by both</small>
      </article> : null; })}</div> : <EmptyStory title="Every duo has a story">The friend you call for advice. The one you always get lost with. Add a connection from your profile.</EmptyStory>}
      <button className="members-text-button" onClick={() => onOpen(userId)}>Explore more relationships<ArrowUpRight size={16}/></button>
    </MemberSection>
    <footer className="members-footer">Your people. A story that keeps going.<span>dare.</span></footer>
  </>;
}
