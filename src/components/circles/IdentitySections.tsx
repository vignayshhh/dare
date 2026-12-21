"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowUpRight, Check, ChevronRight, Heart, Plus, Repeat2, Sparkles } from "lucide-react";
import type { IdentityDraft, IdentityEntry, useGroupIdentity } from "@/hooks/useGroupIdentity";
import { IdentityDialog } from "./IdentityDialog";
import { CircleCrewFigure } from "./CircleCrewFigure";
import "./identity-sections.css";

type StoryKind = "vibe" | "rule" | "origin" | "bucket" | "tradition" | "occurrence" | "lore";
type Member = { id: string; name: string; avatar?: string };
type SectionKind = "vibe" | "rule" | "origin" | "bucket" | "tradition" | "lore";
type Props = { identity: ReturnType<typeof useGroupIdentity>; userId: string; members: Member[]; activeKind?: SectionKind; embeddedVibe?: boolean; archive?: unknown[] };
type Panel = { type: "edit"; kind: StoryKind; entry?: IdentityEntry; parentId?: string } | { type: "detail"; id: string } | { type: "all"; kind: StoryKind } | null;

const sections = {
  vibe: { heading: "Group vibe", action: "Add a vibe", empty: "Which words sound like your friends?", field: "Vibe", prompt: "Always hungry" },
  rule: { heading: "Our group rules", action: "Add a rule", empty: "Write the first agreement everyone can get behind.", field: "Rule", prompt: "Birthday roasts must end with a compliment" },
  origin: { heading: "How we met", action: "Add a chapter", empty: "Who met first? Start with the place, the people and the day you remember.", field: "Chapter title", prompt: "Two strangers at the last empty table" },
  bucket: { heading: "Our bucket list", action: "Add a dream", empty: "Where should the group go, or what should you try together?", field: "Experience", prompt: "Catch the sunrise on a night train" },
  tradition: { heading: "Our traditions", action: "Start a tradition", empty: "What does your group keep coming back to? Give the ritual a name.", field: "Tradition", prompt: "Friday chai on the terrace" },
  occurrence: { heading: "Tradition history", action: "Log an occasion", empty: "Save the next time you do this together.", field: "Occasion", prompt: "Friday chai, monsoon edition" },
  lore: { heading: "Group lore", action: "Tell a story", empty: "Write down the incident everyone still brings up.", field: "Story title", prompt: "The great missing-sandal investigation" },
};
const datedKinds: StoryKind[] = ["origin", "occurrence", "lore"];
const mediaKinds: StoryKind[] = [...datedKinds, "tradition", "bucket"];
const suggestedVibes = ["Chaotic", "Unfiltered", "Adventure seekers", "Always hungry", "Night owls", "Partners in crime", "Professional procrastinators"];
const dateText = (v: string) => new Date(v.slice(0, 10) + "T12:00:00").toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); };

function Chapter({ kind, action, children, cast, embedded = false }: { kind: StoryKind; action: () => void; children: ReactNode; cast?: Member[]; embedded?: boolean }) {
  if (embedded) return <div id={`identity-${kind}`} className="gi-vibe-subsection" aria-label={sections[kind].heading}>
    <div className="gi-section-head"><h3>{sections[kind].heading}</h3><button type="button" className="gi-add" aria-label={sections[kind].action} onClick={action}><Plus size={17}/></button></div>
    {children}
  </div>;
  return <section id={`identity-${kind}`} className={`gi-chapter gi-${kind}`} aria-label={sections[kind].heading}>
    <header className="gi-section-head"><h2>{sections[kind].heading}</h2>
      {cast && <div className="gi-heading-cast" aria-hidden="true">{cast.slice(0,2).map((m,i)=><div className="circle-crew-person" key={m.id}><CircleCrewFigure name={m.name} avatar={m.avatar} index={i}/></div>)}</div>}
      <button type="button" className="gi-add" aria-label={sections[kind].action} onClick={action}><Plus size={18} /></button></header>
    {children}
  </section>;
}

function Media({ entry, full = false }: { entry: {title:string; mediaUrl:string; mediaType?:string}; full?: boolean }) {
  if (!entry.mediaUrl) return null;
  if (entry.mediaType === "video") return <video className="gi-media" src={entry.mediaUrl} playsInline controls={full} muted={!full} preload="metadata" aria-label={entry.title} />;
  return <img className="gi-media" src={entry.mediaUrl} alt={entry.title} loading="lazy" />;
}

function EntryEditor({ kind, entry, parentId, entries, submit, busy }: {
  kind: StoryKind; entry?: IdentityEntry; parentId?: string; entries: IdentityEntry[]; busy: boolean;
  submit: (draft: IdentityDraft, file: File | null) => void;
}) {
  const [title, setTitle] = useState(entry?.title || "");
  const [description, setDescription] = useState(entry?.description || "");
  const [date, setDate] = useState(entry?.date || (kind === "occurrence" ? today() : ""));
  const [frequency, setFrequency] = useState(entry?.frequency || "");
  const [file, setFile] = useState<File | null>(null);
  const [issue, setIssue] = useState("");
  function save(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setIssue("Give this a name first."); return; }
    if (kind === "vibe" && entries.some(other => other.kind === kind && other.id !== entry?.id && other.title.trim().toLowerCase() === title.trim().toLowerCase())) {
      setIssue("Your Circle already has that vibe. Tap it to vote."); return;
    }
    if (kind === "tradition" && !frequency.trim()) {setIssue("Add how often you do this together."); return;}
    const draft: IdentityDraft = { id: entry?.id, kind, title: title.trim(), description: description.trim() };
    if (datedKinds.includes(kind)) draft.date = date;
    if (kind === "tradition") draft.frequency = frequency.trim();
    if (parentId) draft.parentId = parentId;
    submit(draft, file);
  }
  return <form className="gi-form" onSubmit={save}>
    {kind === "vibe" && <div className="gi-chips">{suggestedVibes.filter(v => !entries.some(e => e.kind === kind && e.title.toLowerCase() === v.toLowerCase())).map(v => <button key={v} type="button" aria-pressed={v===title} onClick={()=>setTitle(v)}>{v}</button>)}</div>}
    <label>{sections[kind].field}<input required maxLength={kind === "vibe" ? 48 : 140} value={title} placeholder={sections[kind].prompt} onChange={e=>setTitle(e.target.value)} /></label>
    {kind !== "vibe" && <label>{kind === "origin" ? "Who was there and how did you meet?" : "The story"}<textarea rows={3} maxLength={2000} value={description} onChange={e=>setDescription(e.target.value)} /></label>}
    {datedKinds.includes(kind) && <label>When it happened<input type="date" required={kind !== "origin" && kind !== "lore"} max={today()} value={date} onChange={e=>setDate(e.target.value)} /></label>}
    {kind === "tradition" && <label>How often?<input required maxLength={80} placeholder="Every Friday after class" value={frequency} onChange={e=>setFrequency(e.target.value)} /></label>}
    {mediaKinds.includes(kind) && <label>{entry?.mediaUrl ? "Replace" : "Attach"} a photo{kind === "occurrence" ? " or video" : ""} <small>(optional)</small><input type="file" accept={kind === "occurrence" ? "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" : "image/jpeg,image/png,image/webp"} onChange={e=>setFile(e.target.files?.[0] || null)} /></label>}
    {issue && <p role="alert">{issue}</p>}
    <button className="gi-primary" disabled={busy}>{busy ? "Saving…" : entry ? "Save changes" : sections[kind].action}</button>
  </form>;
}

export function IdentitySections({identity, userId, members, activeKind, embeddedVibe = false}: Props) {
  const {entries} = identity;
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [retired, setRetired] = useState(false);
  const memberName = (id: string) => members.find(m=>m.id===id)?.name || (id===userId ? "You" : "Circle member");
  function open(p: Panel) {setError(""); setPanel(p);}
  function items(kind: StoryKind) {
    const result = entries.filter(e=>e.kind===kind);
    return result.sort((a,b)=> {
      if (datedKinds.includes(kind)) {
        if (!!a.date !== !!b.date) return a.date ? -1 : 1;
        if (a.date !== b.date) return kind==="origin" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
      }
      return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
    });
  }
  async function perform(action:()=>Promise<void>, after?:()=>void) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError("");
    try {await action(); after?.();} catch (e) {setError(e instanceof Error ? e.message : "That change couldn’t be saved. Try again.");}
    finally {pending.current = false; setBusy(false);}
  }
  const edit = (kind: StoryKind, entry?:IdentityEntry, parentId?:string) => open({type:"edit",kind,entry,parentId});
  const detail = (id:string) => open({type:"detail",id});
  const entry = panel?.type==="detail" ? entries.find(e=>e.id===panel.id) : undefined;
  const previewLimit = 3;
  function more(kind: StoryKind, rows:IdentityEntry[]) {
    return rows.length > previewLimit || (kind==="rule" && rows.length>0) ? <button className="gi-more" onClick={()=>open({type:"all",kind})}>View all {kind==="rule" ? "rules" : kind==="origin" ? "chapters" : "stories"} <ChevronRight size={15}/></button> : null;
  }
  function empty(kind: StoryKind) {return <p className="gi-empty">{sections[kind].empty}</p>;}
  function row(e:IdentityEntry, index:number) {
    return <button className={`gi-entry gi-entry-${e.kind}${e.mediaUrl ? " has-photo" : ""}`} key={e.id} onClick={()=>detail(e.id)}>
      {e.kind==="rule" && <span className="gi-rule-n">{String(index+1).padStart(2,"0")}</span>}
      {e.kind!=="rule" && <Media entry={e}/>}
      <span className="gi-entry-copy">
        {e.date && <small>{dateText(e.date)}</small>}
        {e.kind==="tradition" && <small><Repeat2 size={13}/>{e.frequency}</small>}
        <strong>{e.title}</strong>
        {e.kind==="rule" ? <span>Proposed by {memberName(e.authorId)}</span> : e.description && <span>{e.description}</span>}
      </span><ChevronRight className="gi-row-arrow" size={16}/>
    </button>;
  }
  const dreams = items("bucket").filter(e=>(e.status==="completed")===completed);
  const rituals = items("tradition").filter(e=>(e.status==="retired")===retired);
  const allKind = panel?.type==="all" ? panel.kind : null;
  const allItems = allKind ? items(allKind) : [];
  const detailKind = entry?.kind as StoryKind | undefined;
  return <div className="gi-sections">
    {(!activeKind || activeKind === "vibe") && <Chapter kind="vibe" cast={embeddedVibe ? undefined : members} embedded={embeddedVibe} action={()=>edit("vibe")}>
      {items("vibe").length ? <div className="gi-chips">{items("vibe").map((e,i)=><button type="button" className={`gi-vibe-${i%4}`} key={e.id} aria-pressed={e.votes.includes(userId)} disabled={busy} onClick={()=>void perform(()=>identity.vote(e.id,!e.votes.includes(userId)))}>
        {e.votes.includes(userId) ? <Check size={15}/> : <Sparkles size={15}/>} {e.title}{e.votes.length>0 && <small>{e.votes.length}</small>}
      </button>)}</div> : empty("vibe")}
    </Chapter>}
    {error && !panel && <p className="gi-error" role="alert">{error}</p>}
    {(["rule","origin"] as const).filter(kind=>!activeKind || kind===activeKind).map(kind=>{
      const rows = items(kind);
      return <Chapter key={kind} kind={kind} action={()=>edit(kind)}>
        {rows.length ? <div className={`gi-list gi-list-${kind}`}>{rows.slice(0,previewLimit).map(row)}</div> : empty(kind)}
        {more(kind,rows)}
      </Chapter>;
    })}
    {(!activeKind || activeKind === "bucket") && <Chapter kind="bucket" action={()=>edit("bucket")}>
      <div className="gi-switch"><button aria-pressed={!completed} onClick={()=>setCompleted(false)}>Still dreaming</button><button aria-pressed={completed} onClick={()=>setCompleted(true)}>We did it</button></div>
      {dreams.length ? dreams.map(e=><div className="gi-dream" key={e.id}>
        <button className="gi-dream-open" onClick={()=>detail(e.id)}>{completed ? <Check size={18}/> : <ArrowUpRight size={18}/>}<span><strong>{e.title}</strong>{completed && e.date && <small>{dateText(e.date)} · Saved memory</small>}</span></button>
        <button className="gi-vote" aria-label={`Vote for ${e.title}`} aria-pressed={e.votes.includes(userId)} disabled={busy} onClick={()=>void perform(()=>identity.vote(e.id,!e.votes.includes(userId)))}><Heart size={16}/>{e.votes.length}</button>
      </div>) : completed ? <p className="gi-empty">Dreams you’ve lived will stay here as memories.</p> : empty("bucket")}
    </Chapter>}
    {(!activeKind || activeKind === "tradition") && <Chapter kind="tradition" action={()=>edit("tradition")}>
      {items("tradition").some(e=>e.status==="retired") && <div className="gi-switch"><button aria-pressed={!retired} onClick={()=>setRetired(false)}>Ongoing</button><button aria-pressed={retired} onClick={()=>setRetired(true)}>Retired</button></div>}
      {rituals.length ? rituals.map(row) : empty("tradition")}
    </Chapter>}
    {(!activeKind || activeKind === "lore") && <Chapter kind="lore" action={()=>edit("lore")}>
      {items("lore").length ? <div className="gi-list gi-list-lore">{items("lore").slice(0,previewLimit).map(row)}</div> : empty("lore")}
      {more("lore",items("lore"))}
    </Chapter>}
    {panel && <IdentityDialog busy={busy} onClose={()=>open(null)} title={panel.type==="edit" ? panel.entry ? `Edit ${sections[panel.kind].field.toLowerCase()}` : sections[panel.kind].action : allKind ? sections[allKind].heading : detailKind ? sections[detailKind].heading : "Group memory"}>
      {error && <p className="gi-error" role="alert">{error}</p>}
      {panel.type==="edit" && <EntryEditor key={panel.entry?.id || panel.kind} {...panel} entries={entries} busy={busy} submit={(draft,file)=>void perform(()=>identity.save(draft,file),()=>panel.parentId ? detail(panel.parentId) : open(null))}/>}
      {allKind && <div className="gi-all-list">{allItems.map(row)}<button className="gi-primary" onClick={()=>edit(allKind)}>{sections[allKind].action}</button></div>}
      {entry && detailKind && <div className="gi-detail">
        <Media entry={entry} full/><h3>{entry.title}</h3><small>{entry.date && dateText(entry.date)+" · "}{entry.kind==="rule" ? "Proposed by " : "Added by "}{memberName(entry.authorId)}</small>
        {entry.description && <p>{entry.description}</p>}
        {entry.frequency && <p className="gi-frequency"><Repeat2 size={15}/>{entry.frequency}</p>}
        <div className="gi-detail-actions"><button disabled={busy} onClick={()=>edit(detailKind,entry,entry.parentId || undefined)}>Edit</button>
          <button aria-label="Favourite this memory" aria-pressed={entry.votes.includes(userId)} disabled={busy} onClick={()=>void perform(()=>identity.vote(entry.id,!entry.votes.includes(userId)))}><Heart size={15}/>{entry.votes.length}</button>
          {entry.kind==="bucket" && entry.status!=="completed" && <button disabled={busy} onClick={()=>void perform(()=>identity.save({id:entry.id,kind:"bucket",title:entry.title,status:"completed",date:today()}),()=>{setCompleted(true);open(null);})}><Check size={15}/>We did it</button>}
        </div>
        {entry.kind==="tradition" && <>
          <div className="gi-history-heading"><h4>Previous occasions</h4>{entry.status!=="retired" && <button onClick={()=>edit("occurrence",undefined,entry.id)}>{sections.occurrence.action}</button>}</div>
          {items("occurrence").some(e=>e.parentId===entry.id) ? items("occurrence").filter(e=>e.parentId===entry.id).map(row) : empty("occurrence")}
          <button className="gi-more" disabled={busy} onClick={()=>void perform(()=>identity.save({id:entry.id,kind:"tradition",title:entry.title,status:entry.status==="retired"?"active":"retired"}),()=>{setRetired(entry.status!=="retired");open(null);})}>{entry.status==="retired"?"Restart tradition":"Retire tradition"}</button>
        </>}
      </div>}
    </IdentityDialog>}
  </div>;
}
