"use client";
import { useState, type FormEvent } from "react";
import type { Circle } from "@/middleware/services/circles.service";
import type { MembersModel } from "@/hooks/useCircleMembers";
import { IdentityDialog } from "../IdentityDialog";
import { awardCategories, relationshipLabels, profileFor, type MemberDraft, type MemberEntry, type MemberKind } from "./model";

export type EditorRequest = { kind: MemberKind; subjectId: string; entry?: MemberEntry };
export function MemberEditor({ request, model, circle, userId, onClose }: {
  request: EditorRequest; model: MembersModel; circle: Circle; userId: string; onClose: () => void;
}) {
  const { kind, entry, subjectId } = request;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  const member = circle.members.find(m => m.id === subjectId);
  const labels: Record<MemberKind,string> = { profile: "Your character, your words", take: `Your take on ${member?.name || "your friend"}`, relationship: "Every friendship has a thing", award: "Give someone their flowers", question: "Let them get to know you", highlight: "Save a little piece of your lore", milestone: "A moment in your story" };
  const eligible = circle.members.filter(m => m.id !== userId && (kind !== "award" || profileFor(model.entries,m.id)?.data.awardsOptIn));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) || "").trim();
    const draft: MemberDraft = { kind, id: entry?.id, subjectId, title: value("title"), body: value("body") };
    if (kind === "profile") draft.data = {
      bio: value("bio"), personality: value("personality"), interests: value("interests"), obsession: value("obsession"),
      favourites: value("favourites"), bucketList: value("bucketList"), fact: value("fact"),
      awardsOptIn: form.has("awardsOptIn"), takesVisible: form.has("takesVisible"),
    };
    if (kind === "take") draft.title = "My take";
    if (kind === "relationship" || kind === "award") draft.subjectId = value("person");
    if (kind === "question") { draft.data = { options: [0,1,2,3].map(i => value(`option-${i}`)) }; draft.answer = Number(value("answer")); }
    if (kind === "milestone" || kind === "highlight") draft.data = { date: value("date"), mediaPath: form.has("removeMedia") ? "" : entry?.data.mediaPath };
    setBusy(true); setError("");
    try { await model.save(draft,file); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save. Please try again."); }
    finally { setBusy(false); }
  }
  return <IdentityDialog title={labels[kind]} busy={busy} onClose={onClose}>
    <form className="members-form" onSubmit={submit}>
      {kind === "profile" ? <>
        <p>Share as much or as little as you like. These details are just for {circle.name}.</p>
        <label>Your nickname or title<input name="title" maxLength={80} defaultValue={entry?.title} placeholder="The Planner, Chai Enthusiast…" /></label>
        <label>A little about you<textarea name="bio" rows={3} maxLength={500} defaultValue={entry?.data.bio} placeholder="What should your people know?" /></label>
        <label>Your part in the gang<input name="personality" maxLength={160} defaultValue={entry?.data.personality} placeholder="I bring the playlist. And backup snacks." /></label>
        <label>Hobbies & interests<input name="interests" maxLength={200} defaultValue={entry?.data.interests} placeholder="Photography, cricket, terrible puns" /></label>
        <details open={Boolean(entry)}><summary>More about me · optional</summary>
          <label>Current obsession<input name="obsession" maxLength={300} defaultValue={entry?.data.obsession} /></label>
          <label>Favourite things<input name="favourites" maxLength={300} defaultValue={entry?.data.favourites} /></label>
          <label>On my bucket list<input name="bucketList" maxLength={300} defaultValue={entry?.data.bucketList} /></label>
          <label>A random fact<input name="fact" maxLength={300} defaultValue={entry?.data.fact} /></label>
        </details>
        <label className="members-check"><input type="checkbox" name="awardsOptIn" defaultChecked={entry?.data.awardsOptIn ?? false} /><span>Count me in for group awards<small>Opting out removes your nominations and awards.</small></span></label>
        <label className="members-check"><input type="checkbox" name="takesVisible" defaultChecked={entry?.data.takesVisible ?? true} /><span>Show takes about me to the circle<small>When off, only you and each contributor see their take.</small></span></label>
      </> : <>
        {(kind === "relationship" || kind === "award") ? <>
          <p>{kind === "relationship" ? "They’ll confirm before this connection is shared with the circle." : "A fresh celebration every month. Only members who opted in appear here. Spread the love across the gang."}</p>
          <label>{kind === "relationship" ? "Your person" : "Nominate"}<select name="person" required defaultValue={eligible.some(m => m.id===subjectId) ? subjectId : ""} disabled={!!entry}>
            <option value="" disabled>Choose a member</option>{eligible.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select></label>
          {entry && <input type="hidden" name="person" value={subjectId} />}
          <label>{kind === "relationship" ? "Your connection" : "Award"}<select name="title" defaultValue={entry?.title}>{(kind === "relationship" ? relationshipLabels : awardCategories).map(label => <option key={label}>{label}</option>)}</select></label>
          {!eligible.length && <p className="members-note">{kind === "award" ? "No other members have opted into awards yet." : "Invite someone to start a connection."}</p>}
        </> : kind !== "take" && <label>{kind === "question" ? "Your question" : "Give it a title"}<input name="title" required maxLength={160} defaultValue={entry?.title} placeholder={kind === "question" ? "Which food could I eat every day?" : "The story everyone still brings up"} /></label>}
        {kind === "question" ? <>
          {[0,1,2,3].map(i => <label key={i}>Answer {i+1}<input name={`option-${i}`} required maxLength={160} defaultValue={entry?.data.options?.[i]} /></label>)}
          <label>Correct answer<select name="answer" required defaultValue=""><option value="" disabled>Choose the true answer</option>{[0,1,2,3].map(i => <option key={i} value={i}>Answer {i+1}</option>)}</select></label>
          {entry && <p>Updating this question starts a fresh round of guesses.</p>}
        </> : <label>{kind === "take" ? "What makes them, them?" : "The story behind it"}<textarea name="body" required={kind === "take"} rows={4} maxLength={2000} defaultValue={entry?.body} placeholder={kind === "take" ? "The kind of thing you’d say to their face. Keep it kind." : "A little context makes the memory yours."} /></label>}
        {(kind === "milestone" || kind === "highlight") && <label>When it happened {kind === "highlight" && "· optional"}<input type="date" name="date" required={kind === "milestone"} defaultValue={entry?.data.date} max={new Date().toISOString().slice(0,10)} /><small>Only add a date you know.</small></label>}
        {kind === "highlight" && <><label>A favourite photo or video · optional<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={event=>setFile(event.target.files?.[0])}/><small>Choose a moment you contributed. Up to 25 MB, shared only with this circle.</small></label>{entry?.data.mediaPath && <label className="members-check"><input type="checkbox" name="removeMedia"/>Remove the attached photo or video</label>}</>}
        {kind === "take" && <p>Your name appears with your words. {member?.name} can hide or remove this take.</p>}
      </>}
      {error && <p role="alert" className="members-error">{error}</p>}
      <button className="members-primary" disabled={busy || ((kind === "award" || kind === "relationship") && !eligible.length)}>{busy ? "Saving…" : kind === "relationship" ? "Send for confirmation" : kind === "award" ? "Nominate" : "Save to the circle"}</button>
    </form>
  </IdentityDialog>;
}
