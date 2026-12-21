"use client";
import { useState } from "react";
import { ArrowUpRight, Check, Pencil, Plus, Trophy } from "lucide-react";
import type { Circle } from "@/middleware/services/circles.service";
import type { MembersModel } from "@/hooks/useCircleMembers";
import { awardWinners, profileFor, relationshipsFor, type MemberEntry } from "./model";
import { dateLabel, EmptyStory, MemberSection, PersonLink, Portrait, Reaction, type Person } from "./MemberPrimitives";
import type { EditorRequest } from "./MemberEditor";
import { StickmanBody } from "../StickmanBody";

type Props = {
  circle: Circle; userId: string; person: Person; model: MembersModel; onOpen: (id: string) => void;
  onEdit: (request: EditorRequest) => void; onManage: (entry: MemberEntry) => void;
  run: (task: () => Promise<unknown>, message?: string) => void; busy: boolean;
};
function Quiz({ person, model, userId, onEdit, onManage, run, busy }: Pick<Props,"person"|"model"|"userId"|"onEdit"|"onManage"|"run"|"busy">) {
  const [reveals, setReveals] = useState<Record<string,{answer:number;correct:boolean;choice:number}>>({});
  const [index, setIndex] = useState(0);
  const questions = model.entries.filter(e=>e.kind==="question" && e.subject_id===person.id);
  const question=questions[Math.min(index,questions.length-1)];
  const own=person.id===userId;
  const attempt=model.attempts.find(a=>a.question_id===question?.id && a.user_id===userId);
  const reveal=question && reveals[question.id];
  const participants=[...new Set(model.attempts.filter(a=>questions.some(q=>q.id===a.question_id)).map(a=>a.user_id))];
  const completed=participants.filter(id=>questions.length>0 && questions.every(q=>model.attempts.some(a=>a.question_id===q.id && a.user_id===id)));
  const scores=completed.map(id=>({id,score:model.attempts.filter(a=>a.user_id===id && a.correct && questions.some(q=>q.id===a.question_id)).length}));
  const best=scores.length ? Math.max(...scores.map(s=>s.score)) : 0;
  const mine=model.attempts.filter(a=>a.user_id===userId && a.correct && questions.some(q=>q.id===a.question_id)).length;
  async function guess(choice: number) {
    if (!question) return;
    const result=await model.action<{answer:number;correct:boolean;choice:number}>("guess",question.id,choice);
    setReveals(old=>({...old,[question.id]:result}));
  }
  return <>
    {question ? <div className="member-quiz">
      <div className="member-quiz-portrait"><Portrait person={person}/><span>How well<br/>do you know<br/>{person.name}?</span></div><div className="member-quiz-meta"><span>THE {person.name.toUpperCase()} QUIZ</span><span>{Math.min(index+1,questions.length)} / {questions.length}</span></div>
      <h3>{question.title}</h3>
      <div className="member-quiz-options">{question.data.options?.map((option,i)=><button key={i} disabled={busy || own || !!attempt} className={reveal?.answer===i ? "is-answer" : attempt?.choice===i ? "is-chosen" : ""} onClick={()=>run(()=>guess(i))}><span>{String.fromCharCode(65+i)}</span>{option}{reveal?.answer===i && <Check size={17}/>}</button>)}</div>
      {reveal ? <p role="status">{reveal.correct ? "You knew it." : "One more thing you know about them."} The answer is <strong>{question.data.options?.[reveal.answer]}</strong>.</p> : attempt ? <button className="members-text-button" disabled={busy} onClick={()=>run(()=>guess(attempt.choice ?? 0))}>Revisit the answer<ArrowUpRight size={15}/></button> : <p>{own ? "Your answers stay secret until someone guesses." : "Make a guess. Find out a little more."}</p>}
      <div className="member-quiz-navigation"><button disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Previous</button>{!own && <small>{mine} / {questions.length} discovered</small>}<button disabled={index>=questions.length-1} onClick={()=>setIndex(i=>i+1)}>Next question</button></div>
      {own && <button className="members-text-button" onClick={()=>onManage(question)}>Edit or remove this question<Pencil size={14}/></button>}
      {scores.length>0 && <p className="members-note">{scores.filter(s=>s.score===best).length===1 ? "A friend has" : `${scores.filter(s=>s.score===best).length} friends have`} discovered {best} of {questions.length} answers. {best===questions.length ? "They know the little things." : "There’s always more to discover."}</p>}
    </div> : <EmptyStory title={own ? "What would only your people know?" : `${person.name} is still a little mysterious`}>{own ? "Add a question and four possible answers. Let the gang guess." : "Their first question will appear here when they’re ready."}</EmptyStory>}
    {own && <button className="members-text-button" disabled={questions.length>=10} onClick={()=>onEdit({kind:"question",subjectId:userId})}><Plus size={16}/>Add a question</button>}
  </>;
}

export function MemberProfile({ circle, userId, person, model, onOpen, onEdit, onManage, run, busy }: Props) {
  const [allRelationships,setAllRelationships]=useState(false);
  const [activeTab,setActiveTab]=useState<"takes"|"relationships"|"story"|"about">("takes");
  const profile=profileFor(model.entries,person.id), own=person.id===userId;
  const takes=model.entries.filter(e=>e.kind==="take" && e.subject_id===person.id);
  const myTake=takes.find(e=>e.author_id===userId);
  const relationships=relationshipsFor(model.entries,person.id);
  const awards=awardWinners(model.entries,model.votes).filter(e=>e.subject_id===person.id && e.round!==model.round);
  const highlights=model.entries.filter(e=>e.kind==="highlight" && e.subject_id===person.id);
  const joined=model.joined.find(m=>m.user_id===person.id)?.joined_at;
  const history=model.entries.filter(e=>e.kind==="milestone" && e.subject_id===person.id && e.data.date).sort((a,b)=>(a.data.date || "").localeCompare(b.data.date || ""));
  const facts=Object.entries({"Currently obsessed with":profile?.data.obsession,"Favourite things":profile?.data.favourites,"On the bucket list":profile?.data.bucketList,"A little-known fact":profile?.data.fact}).filter(([,v])=>v);
  const editButton=(kind:EditorRequest["kind"],label:string)=><button className="members-text-button" onClick={()=>onEdit({kind,subjectId:userId})}><Plus size={15}/>{label}</button>;
  return <>
    <header className="member-profile-hero">
      <div className="member-profile-photo"><Portrait person={person} large/><div className="member-profile-cameo is-right"><StickmanBody label={person.name} avatar={person.avatar} statusId="available" color="#f2f0e8"/></div><div className="member-profile-cameo is-left"><StickmanBody label={person.name} avatar={person.avatar} statusId="available" color="#f2f0e8"/></div><div className="member-photo-caption"><h1>{person.name}</h1>{profile?.title && <span>{profile.title}</span>}</div>{own && <span className="member-you-tag">YOUR STORY</span>}</div>
      <div className="member-profile-intro"><p>{profile?.data.bio || (own ? "Add a little about yourself." : `${person.name} hasn't added a bio yet.`)}</p>
        {profile?.data.interests && <div className="member-interests">{profile.data.interests.split(",").filter(s=>s.trim()).map((interest,i)=><span key={i}>{interest.trim()}</span>)}</div>}
        {own && <button className="members-primary" disabled={model.loading || !!model.error} onClick={()=>onEdit({kind:"profile",subjectId:userId,entry:profile})}><Pencil size={15}/>{profile ? "Edit my story" : "Add my story"}</button>}
      </div>
    </header>
    <nav className="member-story-tabs" aria-label={`${person.name}'s story sections`} role="tablist">{([ ["takes","Their takes"], ["relationships","Relationships"], ["story","Their story"], ["about","About"] ] as const).map(([tab,label])=><button key={tab} role="tab" aria-selected={activeTab===tab} onClick={()=>setActiveTab(tab)}>{label}</button>)}</nav>
    {activeTab==="takes" && <MemberSection number="01" title={`What others think about ${person.name}`}>
      {profile?.data.takesVisible===false && <p className="members-note">{own ? "Takes about you are private. Only you and each contributor can see their words." : "This member keeps takes private. Only you and they can see your contribution."}</p>}
      <div className="member-takes">{takes.map((entry,i)=>{const author=circle.members.find(m=>m.id===entry.author_id);return author ? <article key={entry.id} className={`member-take tone-${i%3}`}><span className="member-quote-mark" aria-hidden="true">“</span><blockquote>{entry.body}</blockquote><PersonLink person={author} onOpen={onOpen} caption="Their take"/><div className="member-contribution-actions"><Reaction entry={entry} selected={model.reactions.some(r=>r.entry_id===entry.id && r.user_id===userId)} disabled={busy} onReact={()=>run(()=>model.action("react",entry.id,!model.reactions.some(r=>r.entry_id===entry.id && r.user_id===userId)))}/><button aria-label={`Options for ${author.name}’s take`} onClick={()=>onManage(entry)}>Options</button></div></article> : null;})}</div>
      {!takes.length && <EmptyStory title="A few words can mean a lot">{own ? "Your people can leave their take here. You choose what stays." : `What’s one thing you appreciate about ${person.name}? Be the first to tell them.`}</EmptyStory>}
      {!own && <button className="members-primary" disabled={model.loading || !!model.error} onClick={()=>onEdit({kind:"take",subjectId:person.id,entry:myTake})}><Pencil size={15}/>{myTake ? "Edit my take" : `Give ${person.name} your take`}</button>}
      {own && <button className="members-text-button" onClick={()=>onEdit({kind:"profile",subjectId:userId,entry:profile})}>Manage who sees my takes<ArrowUpRight size={15}/></button>}
    </MemberSection>}
    {activeTab==="relationships" && <MemberSection number="02" title="Their relationships" action={own ? editButton("relationship","Add") : undefined}>
      <div className="member-relationships">{(allRelationships ? relationships : relationships.slice(0,3)).map(entry=>{
        const other=circle.members.find(m=>m.id===(entry.author_id===person.id ? entry.subject_id : entry.author_id));if(!other)return null;
        return <article key={entry.id}><span className="members-duo-label">{entry.title}</span><PersonLink person={other} onOpen={onOpen}/>{entry.body && <p>{entry.body}</p>}<div className="member-relationship-status"><small>{entry.status==="confirmed" ? "✓ Confirmed by both" : "Private · waiting for confirmation"}</small>{entry.status==="pending" && entry.subject_id===userId && <button disabled={busy} onClick={()=>run(()=>model.action("confirm",entry.id),"Your connection is now shared with the circle.")}>Confirm</button>}{(entry.author_id===userId || entry.subject_id===userId) && <button onClick={()=>onManage(entry)}>{entry.status==="pending" && entry.subject_id===userId ? "Decline" : "Manage"}</button>}</div></article>;
      })}</div>
      {!relationships.length && <EmptyStory title="The best stories have a co-star">{own ? "Add your person and a connection. They get the final say before it appears here." : "Their confirmed connections will appear here."}</EmptyStory>}
      {relationships.length>3 && <button className="members-text-button" aria-expanded={allRelationships} onClick={()=>setAllRelationships(v=>!v)}>{allRelationships ? "Show fewer relationships" : `View All Relationships (${relationships.length})`}<ArrowUpRight size={15}/></button>}
    </MemberSection>}
    {activeTab==="story" && <>
    <MemberSection number="03" title="Group awards">
      {awards.length ? <div className="member-award-shelf">{awards.map(entry=><article key={entry.id}><Trophy size={32}/><span>{entry.data.occasion}</span><h3>{entry.title}</h3>{entry.body && <p>{entry.body}</p>}</article>)}</div> : <EmptyStory title="Room for a little recognition">{profile?.data.awardsOptIn ? "This month’s votes are still open. Awards appear when the month ends." : own ? "Join group awards from Edit my story, whenever you feel like it." : "Awards are optional. There are plenty of other ways to appreciate them."}</EmptyStory>}
    </MemberSection>
    <MemberSection number="04" title="Who knows me best?">
      <Quiz key={person.id} person={person} model={model} userId={userId} onEdit={onEdit} onManage={onManage} run={run} busy={busy}/>
      <QuizFriends circle={circle} person={person} model={model} onOpen={onOpen}/>
    </MemberSection>
    <MemberSection number="05" title="Their highlights" action={own ? editButton("highlight","Curate") : undefined}>
      {highlights.length ? <div className="member-highlights">{highlights.map((entry,i)=><article key={entry.id}>{entry.data.mediaUrl && (entry.data.mediaType === "video" ? <video className="member-highlight-media" src={entry.data.mediaUrl} controls playsInline preload="metadata" aria-label={entry.title}/> : <button className="member-highlight-media-open" aria-label={`Open ${entry.title}`} onClick={()=>onManage(entry)}><img className="member-highlight-media" src={entry.data.mediaUrl} alt={entry.title} loading="lazy"/></button>)}<span className="members-eyebrow">SAVED TO THE STORY / {(i+1).toString().padStart(2,"0")}</span><button className="member-highlight-open" onClick={()=>onManage(entry)}><h3>{entry.title}</h3><ArrowUpRight size={20}/></button><p>{entry.body}</p>{entry.data.date && <small>{dateLabel(entry.data.date)}</small>}<Reaction entry={entry} selected={model.reactions.some(r=>r.entry_id===entry.id && r.user_id===userId)} disabled={busy} onReact={()=>run(()=>model.action("react",entry.id,!model.reactions.some(r=>r.entry_id===entry.id && r.user_id===userId)))}/></article>)}</div> : <EmptyStory title="The good bits belong here">{own ? "Save a legendary dare, a funny verdict, or a moment you never want the gang to forget." : `${person.name} hasn’t picked their highlights yet. The best bits are worth waiting for.`}</EmptyStory>}
    </MemberSection>
    </>}
    {activeTab==="about" && <>
    <MemberSection number="06" title={`More about ${person.name}`} action={own ? <button className="members-text-button" onClick={()=>onEdit({kind:"profile",subjectId:userId,entry:profile})}><Pencil size={15}/>Edit</button> : undefined}>
      {facts.length ? <dl className="member-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <EmptyStory title="A little mystery is allowed">{own ? "Current obsessions, favourite things, your next big adventure. Share only what feels like you." : "They’ll share the little things in their own time."}</EmptyStory>}
    </MemberSection>
    <MemberSection number="07" title="Friendship history" action={own ? editButton("milestone","Add a moment") : undefined}>
      {(joined || history.length) ? <ol className="member-timeline">{joined && <li><time>{dateLabel(joined)}</time><h3>Joined {circle.name}</h3></li>}{history.map(entry=><li key={entry.id}><time>{dateLabel(entry.data.date)}</time><h3>{entry.title}</h3><p>{entry.body}</p><small>Shared by {person.name}</small>{own && <button className="members-text-button" onClick={()=>onManage(entry)}>Edit this moment<Pencil size={13}/></button>}</li>)}</ol> : <EmptyStory title="A story still being written">Only the moments we know belong here. Add a memory when you’re ready.</EmptyStory>}
    </MemberSection>
    </>}
  </>;
}

function QuizFriends({circle,person,model,onOpen}:Pick<Props,"circle"|"person"|"model"|"onOpen">) {
  const questions=model.entries.filter(e=>e.kind==="question" && e.subject_id===person.id);
  if (!questions.length) return null;
  const scores=circle.members.filter(p=>p.id!==person.id && questions.every(q=>model.attempts.some(a=>a.question_id===q.id && a.user_id===p.id))).map(p=>({person:p,score:model.attempts.filter(a=>a.user_id===p.id && a.correct && questions.some(q=>q.id===a.question_id)).length}));
  if (!scores.length) return null;
  const best=Math.max(...scores.map(s=>s.score));
  return <div className="member-quiz-friends"><h3>They know {person.name} best · this quiz</h3>{scores.filter(s=>s.score===best).map(s=><PersonLink key={s.person.id} person={s.person} onOpen={onOpen} caption={`${s.score} of ${questions.length} little things discovered`}/>)}</div>;
}
