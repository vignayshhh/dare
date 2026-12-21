"use client";
import { useEffect, useState } from "react";
import { membersPreview, previewAnswers, previewPeople, previewViewer } from "@/components/circles/members/membersPreview";
import { profileFor, type MemberDraft, type MembersSnapshot } from "@/components/circles/members/model";
import type { MembersModel } from "./useCircleMembers";
import { createUuid } from "@/utils/uuid";

type PreviewState={snapshot:MembersSnapshot;answers:Record<string,number>};
function initial():PreviewState{return structuredClone({snapshot:membersPreview,answers:previewAnswers});}
export function useMembersPreview(key:string):MembersModel {
  const storageKey=`dare-members-preview-v2:${key}`;
  const [state,setState]=useState<PreviewState>(initial);
  useEffect(()=>{try{const saved=localStorage.getItem(storageKey);if(saved){const parsed=JSON.parse(saved);if(parsed.snapshot?.round===membersPreview.round)setState(parsed);}}catch{/* Preview remains usable when storage is unavailable. */}},[storageKey]);
  function commit(next:PreviewState){localStorage.setItem(storageKey,JSON.stringify(next));setState(next);}
  async function save(draft:MemberDraft,file?:File){
    if(draft.subjectId!==previewViewer && ["profile","question","highlight","milestone"].includes(draft.kind))throw new Error("Only edit your own story.");
    if(["take","relationship","award"].includes(draft.kind) && draft.subjectId===previewViewer)throw new Error("Choose another member.");
    const next=structuredClone(state),rows=next.snapshot.entries;
    const existing=rows.find(e=>e.id===draft.id || ((draft.kind==="profile" || draft.kind==="take") && e.kind===draft.kind && e.author_id===previewViewer && e.subject_id===draft.subjectId));
    if(existing && existing.author_id!==previewViewer)throw new Error("Only edit your own contribution.");
    const id=existing?.id || createUuid();
    const data={...draft.data};
    if(draft.kind==="award"){
      if(!profileFor(rows,draft.subjectId)?.data.awardsOptIn)throw new Error("This member has not opted into awards.");
      if(rows.some(e=>e.kind==="award" && e.round===next.snapshot.round && e.subject_id===draft.subjectId && e.title===draft.title))throw new Error("They’re already nominated. Give them your vote.");
      if(rows.filter(e=>e.kind==="award" && e.round===next.snapshot.round && e.subject_id===draft.subjectId && e.author_id===previewViewer).length>=2)throw new Error("Spread the love: nominate someone else this month.");
      data.occasion=new Date(`${next.snapshot.round}T12:00:00`).toLocaleDateString("en",{month:"long",year:"numeric"});
    }
    if(draft.kind==="relationship" && rows.some(e=>e.id!==id && e.kind==="relationship" && e.title===draft.title && [e.author_id,e.subject_id].includes(previewViewer) && [e.author_id,e.subject_id].includes(draft.subjectId)))throw new Error("You already have this connection.");
    if(draft.kind==="question"){
      if(new Set(data.options?.map(o=>o.trim().toLowerCase())).size!==4 || draft.answer===undefined)throw new Error("Add four different answers and choose the correct one.");
      next.answers[id]=draft.answer;next.snapshot.attempts=next.snapshot.attempts.filter(a=>a.question_id!==id);
    }
    if(draft.kind==="profile" && !data.awardsOptIn)next.snapshot.entries=rows.filter(e=>!(e.kind==="award" && e.subject_id===previewViewer));
    if(file){
      if(!["image/jpeg","image/png","image/webp","video/mp4","video/webm"].includes(file.type) || file.size>2*1024*1024)throw new Error("For this device-only preview, choose media under 2 MB.");
      data.mediaUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});data.mediaType=file.type.startsWith("video/") ? "video" : "image";
    }else if(draft.kind==="highlight"){data.mediaUrl=existing?.data.mediaUrl;data.mediaType=existing?.data.mediaType;}
    next.snapshot.entries=next.snapshot.entries.filter(e=>e.id!==id).concat({id,kind:draft.kind,author_id:previewViewer,subject_id:draft.subjectId,title:draft.title,body:draft.body || "",data,status:draft.kind==="relationship" ? "pending" : "active",round:draft.kind==="award" ? next.snapshot.round : null,created_at:existing?.created_at || new Date().toISOString()});
    commit(next);
  }
  async function action<T=void>(action:string,id:string,value:unknown=null):Promise<T>{
    const next=structuredClone(state),snapshot=next.snapshot,entry=snapshot.entries.find(e=>e.id===id);
    if(!entry)throw new Error("This contribution is no longer here.");
    let result:unknown={};
    if(action==="remove"){
      if(![entry.author_id,entry.subject_id].includes(previewViewer))throw new Error("Only remove contributions you own or that are about you.");
      snapshot.entries=snapshot.entries.filter(e=>e.id!==id);snapshot.votes=snapshot.votes.filter(v=>v.entry_id!==id);snapshot.reactions=snapshot.reactions.filter(v=>v.entry_id!==id);snapshot.attempts=snapshot.attempts.filter(a=>a.question_id!==id);
    }else if(action==="vote"){
      if(entry.subject_id===previewViewer || entry.round!==snapshot.round)throw new Error("Vote for another person in this month’s awards.");
      snapshot.votes=snapshot.votes.filter(v=>!(v.user_id===previewViewer && snapshot.entries.some(e=>e.id===v.entry_id && e.title===entry.title && e.round===entry.round)));
      if(value){if(snapshot.votes.filter(v=>v.user_id===previewViewer && snapshot.entries.some(e=>e.id===v.entry_id && e.subject_id===entry.subject_id && e.round===entry.round)).length>=2)throw new Error("Spread the love: choose someone else this month.");snapshot.votes.push({entry_id:id,user_id:previewViewer});}
    }else if(action==="react"){
      snapshot.reactions=snapshot.reactions.filter(v=>!(v.entry_id===id && v.user_id===previewViewer));if(value)snapshot.reactions.push({entry_id:id,user_id:previewViewer});
    }else if(action==="guess"){
      if(entry.subject_id===previewViewer)throw new Error("Play a friend’s quiz.");
      const existing=snapshot.attempts.find(a=>a.question_id===id && a.user_id===previewViewer);const choice=existing?.choice ?? Number(value),answer=next.answers[id];
      if(!existing)snapshot.attempts.push({question_id:id,user_id:previewViewer,choice,correct:choice===answer});result={answer,correct:choice===answer,choice};
    }else if(action==="confirm"){
      if(entry.subject_id!==previewViewer)throw new Error("Only the other person can confirm. In Preview, you’re Mira.");entry.status="confirmed";
    }else if(action==="report"){
      snapshot.entries=snapshot.entries.filter(e=>e.id!==id);
    }
    commit(next);return result as T;
  }
  const visible=state.snapshot.entries.filter(e=>(e.kind!=="relationship" || e.status==="confirmed" || [e.author_id,e.subject_id].includes(previewViewer)) && (e.kind!=="take" || [e.author_id,e.subject_id].includes(previewViewer) || profileFor(state.snapshot.entries,e.subject_id)?.data.takesVisible!==false));
  return {...state.snapshot,entries:visible,joined:state.snapshot.joined.filter(m=>previewPeople.some(p=>p.id===m.user_id)),loading:false,error:"",reload:async()=>{},save,action};
}
