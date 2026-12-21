"use client";
import { useRef, useState, useEffect, type ReactNode } from "react";
import { ArrowLeft, Check, Copy, RefreshCw, UserPlus, X } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useCirclesStore } from "@/stores/useCirclesStore";
import { circlesService, type Circle } from "@/middleware/services/circles.service";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import { useMembersPreview } from "@/hooks/useMembersPreview";
import { previewPeople, previewViewer } from "./members/membersPreview";
import { useCircleMembers, type MembersModel } from "@/hooks/useCircleMembers";
import { IdentityDialog } from "./IdentityDialog";
import { MemberEditor, type EditorRequest } from "./members/MemberEditor";
import { MembersOverview } from "./members/MembersOverview";
import { MemberProfile } from "./members/MemberProfile";
import { EmptyStory, dateLabel } from "./members/MemberPrimitives";
import type { MemberEntry } from "./members/model";
import "./group-identity.css";
import "./members/members.css";

type Navigation = { memberId?: string; onBack: () => void; onOverview: () => void; onOpen: (id: string) => void };
export function MembersExperience(props: Navigation) {
  const showcase = useShowcaseMode();
  const [sample,setSample] = useState(true);
  const preview = showcase && (props.memberId ? props.memberId.startsWith("sample-") : sample);
  const circle = useCirclesStore(s=>s.circles.find(c=>c.id===s.activeId));
  const userId = useAuthStore(s=>s.user?.id);
  if (!circle || !userId) return <main className="members-screen"><div className="members-page"><button className="members-back" onClick={props.onBack}><ArrowLeft size={20}/>Back to circle</button><EmptyStory title="Your circle is waiting">Choose a circle to meet your people.</EmptyStory></div></main>;
  const modeControl = showcase ? <div className="identity-mode" aria-label="Choose Members view"><button aria-pressed={!preview} onClick={()=>{setSample(false);props.onOverview();}}>Your Circle</button><button aria-pressed={preview} onClick={()=>{setSample(true);props.onOverview();}}>Preview</button></div> : undefined;
  return preview ? <PreviewMembersBook key={`preview:${circle.id}:${userId}`} {...props} circle={{...circle,name:"Last Bench Club",avatar:"/images/members-previews/members-cover.webp",members:previewPeople,ownerId:previewViewer}} userId={previewViewer} previewKey={`${circle.id}:${userId}`} modeControl={modeControl}/> : <MembersBook key={`${circle.id}:${userId}`} {...props} circle={circle} userId={userId} modeControl={modeControl}/>;
}

type BookProps=Navigation & {circle:Circle;userId:string;modeControl?:ReactNode};
export function MembersBook(props:BookProps) {
  const model=useCircleMembers(props.circle.id,props.userId);
  return <MembersContent {...props} model={model}/>;
}
function PreviewMembersBook(props:BookProps & {previewKey:string}) {
  const model=useMembersPreview(props.previewKey);
  return <MembersContent {...props} model={model} preview/>;
}
function MembersContent({circle,userId,memberId,onBack,onOverview,onOpen,model,modeControl,preview=false}:BookProps & {model:MembersModel;preview?:boolean}) {
  const [editor,setEditor]=useState<EditorRequest|null>(null);
  const [managed,setManaged]=useState<MemberEntry|null>(null);
  const [confirmRemoval,setConfirmRemoval]=useState(false);
  const [report,setReport]=useState(false);
  const [reason,setReason]=useState("");
  const [busy,setBusy]=useState(false);
  const busyRef=useRef(false);
  const [notice,setNotice]=useState("");
  const [actionError,setActionError]=useState("");
  const [invite,setInvite]=useState<{url:string;expiresAt:string}|null>(null);
  const [reportQueue,setReportQueue]=useState(false);
  const page=useRef<HTMLElement>(null);
  const overviewScroll=useRef(0);
  const active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  useEffect(()=>{
    if(page.current)page.current.scrollTop=memberId ? 0 : overviewScroll.current;
    page.current?.focus({preventScroll:true});
    setEditor(null);setManaged(null);setNotice("");setActionError("");setReportQueue(false);
  },[memberId]);
  const person=circle.members.find(m=>m.id===memberId);
  const canInvite=!preview && (circle.ownerId===userId || circle.invitePermission==="members");
  async function run(task:()=>Promise<unknown>,message="") {
    if(busyRef.current)return;
    busyRef.current=true;setBusy(true);setActionError("");setNotice("");
    try {await task();if(active.current)setNotice(message);}
    catch(cause){if(active.current)setActionError(cause instanceof Error ? cause.message : "Could not complete that. Please try again.");}
    finally{busyRef.current=false;if(active.current)setBusy(false);}
  }
  function open(id:string){if(!memberId)overviewScroll.current=page.current?.scrollTop || 0;onOpen(id);}
  function manage(entry:MemberEntry){setManaged(entry);setConfirmRemoval(false);setReport(false);setReason("");setActionError("");}
  function edit(request:EditorRequest){setManaged(null);setEditor(request);}
  const isOwner=circle.ownerId===userId;
  const canRemove=managed && (managed.author_id===userId || managed.subject_id===userId || isOwner);
  const canEdit=managed && managed.author_id===userId && managed.kind!=="award";
  return <main className="members-screen" aria-label={person ? `${person.name}’s member profile` : "Members overview"} ref={page} tabIndex={-1}>
    <div className="members-page">
      <nav className="members-nav" aria-label="Members navigation"><button className="members-back" onClick={memberId ? onOverview : onBack} aria-label={memberId ? "Back to Members overview" : "Back to Friends Circles"}><ArrowLeft size={21}/></button><span>{memberId ? person?.name || "Member" : "Members"}<small>{circle.name}</small></span>{!memberId && modeControl}{!memberId && canInvite && <button className="members-invite" disabled={busy} onClick={()=>run(async()=>{const result=await circlesService.invite(circle.id);if(active.current)setInvite({url:`${window.location.origin}/?circleInvite=${result.token}`,expiresAt:result.expiresAt});})}><UserPlus size={16}/>Invite</button>}{memberId && <button className="members-all" onClick={onOverview}>All members</button>}</nav>
      {model.loading && <div className="members-loading" role="status"><span/><span/><p>Opening the circle’s stories…</p></div>}
      {model.error && <div role="alert" className="members-error">{model.error}<button onClick={()=>void model.reload()}><RefreshCw size={15}/>Try again</button></div>}
      {actionError && !managed && !invite && <p role="alert" className="members-error">{actionError}</p>}
      {notice && <div className="members-notice" role="status"><Check size={16}/>{notice}<button aria-label="Dismiss message" onClick={()=>setNotice("")}><X size={15}/></button></div>}
      {memberId ? person ? <MemberProfile key={person.id} circle={circle} person={person} userId={userId} model={model} onOpen={open} onEdit={edit} onManage={manage} run={run} busy={busy}/> : <EmptyStory title="This chapter is no longer here">This person may have left the circle. Return to Members to explore your people.</EmptyStory> : <MembersOverview circle={circle} userId={userId} model={model} onOpen={open} onEdit={edit} run={run} busy={busy}/>}
      {isOwner && model.reports.length>0 && <button className="members-report-queue" onClick={()=>setReportQueue(true)}>Review reported contributions ({model.reports.length})</button>}
    </div>
    {editor && <MemberEditor request={editor} model={model} circle={circle} userId={userId} onClose={()=>setEditor(null)}/>}
    {invite && <IdentityDialog title={`Bring someone into ${circle.name}`} onClose={()=>setInvite(null)} busy={busy}><div className="members-form"><p>Send this private invitation to someone you want in your circle.</p><label>Invitation link<input value={invite.url} readOnly onFocus={e=>e.currentTarget.select()}/></label><small>Expires {dateLabel(invite.expiresAt)}. They join only after accepting.</small><button className="members-primary" disabled={busy} onClick={()=>run(()=>navigator.clipboard.writeText(invite.url),"Invitation copied. Ready to share.")}><Copy size={16}/>Copy invitation</button>{notice && <p role="status">{notice}</p>}{actionError && <p role="alert">{actionError} You can also select and copy the link above.</p>}</div></IdentityDialog>}
    {managed && <IdentityDialog title={managed.kind==="take" ? "A take, with care" : managed.title} busy={busy} onClose={()=>setManaged(null)}><div className="members-form">
      {managed.data.mediaUrl && (managed.data.mediaType === "video" ? <video src={managed.data.mediaUrl} controls playsInline aria-label={managed.title}/> : <img src={managed.data.mediaUrl} alt={managed.title}/>)}<p>{managed.body || managed.title}</p><small>Shared by {circle.members.find(m=>m.id===managed.author_id)?.name || "a circle member"}{managed.data.date ? ` · ${dateLabel(managed.data.date)}` : ""}</small>
      {confirmRemoval ? <><p>Remove this contribution from the circle? This also removes its reactions and any quiz guesses.</p><button className="members-danger" disabled={busy} onClick={()=>run(async()=>{await model.action("remove",managed.id);setManaged(null);},"Contribution removed.")}>Remove contribution</button><button onClick={()=>setConfirmRemoval(false)}>Keep it</button></> : report ? <form onSubmit={e=>{e.preventDefault();void run(async()=>{await model.action("report",managed.id,reason.trim());setManaged(null);},preview ? "Hidden in this preview. No report was sent." : "Reported to your Circle owner and hidden from your view.");}}><label>What should the Circle owner know?<textarea required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} rows={4}/></label><p>Reports are private. The Circle owner can review and remove this contribution.</p><button className="members-primary" disabled={busy || !reason.trim()}>Report contribution</button></form> : <>
        {canEdit && <button className="members-primary" onClick={()=>edit({kind:managed.kind,subjectId:managed.subject_id,entry:managed})}>Edit my contribution</button>}
        {canRemove && <button className="members-danger" onClick={()=>setConfirmRemoval(true)}>{managed.kind==="relationship" && managed.status==="pending" && managed.subject_id===userId ? "Decline connection" : "Remove contribution"}</button>}
        {managed.author_id!==userId && <button className="members-text-button" onClick={()=>setReport(true)}>Report this contribution</button>}
      </>}{actionError && <p role="alert" className="members-error">{actionError}</p>}
    </div></IdentityDialog>}
    {reportQueue && <IdentityDialog title="Care for your circle" onClose={()=>setReportQueue(false)} busy={busy}><div className="members-form">{model.reports.map(r=>{const entry=model.entries.find(e=>e.id===r.entry_id);return <article key={`${r.entry_id}:${r.reporter_id}`}><h3>{entry?.title || "Reported contribution"}</h3><p>{entry?.body}</p><p>Reason: {r.reason}</p><small>From {circle.members.find(m=>m.id===r.reporter_id)?.name || "a member"}</small><div className="member-contribution-actions"><button disabled={busy} onClick={()=>run(()=>model.action("remove",r.entry_id),"Reported contribution removed.")}>Remove</button><button disabled={busy} onClick={()=>run(()=>model.action("dismiss_report",r.entry_id),"Report reviewed.")}>Keep contribution</button></div></article>;})}{actionError && <p role="alert">{actionError}</p>}</div></IdentityDialog>}
  </main>;
}
