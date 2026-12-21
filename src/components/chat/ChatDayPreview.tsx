"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Check, ChevronDown, LockKeyhole, MessageCircle, Users, X } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import "./chat-day-preview.css";

const moods = ["Great", "Okay", "Mixed", "Draining", "Rough"] as const;
type Mood = typeof moods[number];
type Audience = "private" | "circle" | "friends";
export type DayPreviewFriend = { id: string; name: string; avatar?: string };

function MoodFace({ mood }: { mood: Mood }) {
  return <svg viewBox="0 0 44 44" fill="none" aria-hidden="true" className="day-mood-face">
    <circle cx="22" cy="23" r="16" stroke="currentColor" strokeWidth="1.8" />
    {mood === "Rough" ? <path d="m13 17 5 3-5 3m18-6-5 3 5 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : <><circle cx="16" cy="20" r="1.5" fill="currentColor" /><circle cx="28" cy="20" r="1.5" fill="currentColor" /></>}
    <path d={mood === "Great" ? "M14 27q8 11 16 0" : mood === "Okay" ? "M16 28q6 5 12 0" : mood === "Mixed" ? "M14 29q4-5 8 0t8 0" : mood === "Draining" ? "M16 30q6-5 12 0" : "M17 30h10"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    {mood === "Great" && <path d="M7 5 9 8M21 1v4M36 5l-2 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
  </svg>;
}

/** Deliberately local-only: this concept never publishes or changes profile status. */
export function ChatDayPreview({ active, onDismiss, user, circleName, friends, children }: {
  active: boolean;
  onDismiss: () => void;
  user: { id: string; name: string; avatar?: string };
  circleName?: string;
  friends: DayPreviewFriend[];
  children: ReactNode;
}) {
  const [mood, setMood] = useState<Mood | null>(null);
  const [note, setNote] = useState("");
  const [audience, setAudience] = useState<Audience>("private");
  const [selected, setSelected] = useState<string[]>([]);
  const [openToChat, setOpenToChat] = useState(false);
  const [modal, setModal] = useState(false);
  const [finished, setFinished] = useState(false);
  const [railGone, setRailGone] = useState(active);
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  const showModal = active && modal;
  const audienceName = audience === "private" ? "Just for me" : audience === "circle" ? circleName : `${selected.length} ${selected.length === 1 ? "friend" : "friends"}`;
  const valid = audience !== "friends" || selected.length > 0;

  useEffect(() => {
    if (!active) {
      const reset = window.setTimeout(() => { setRailGone(false); setModal(false); }, 0);
      return () => window.clearTimeout(reset);
    }
    const timer = window.setTimeout(() => setRailGone(true), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260);
    return () => window.clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!showModal) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus({ preventScroll: true });
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setModal(false); }
      if (event.key !== "Tab") return;
      const elements = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, select') || []).filter(el => el.getClientRects().length);
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", handleKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [showModal]);

  function choose(value: Mood) { setMood(value); setFinished(false); setModal(true); }

  return <div className={`chat-day-switch ${active ? "is-evening" : ""}`}>
    <div className="chat-day-original" hidden={active && railGone} inert={active} aria-hidden={active}>{children}</div>
    {active && <section className="chat-day-scene" aria-label="My day preview">
      <div className="chat-day-heading">
        <div className="day-hanging-character" aria-label={`${user.name}’s stickman`}>
          <span className="day-stick-body"><i /><i /><i /></span>
          <span className="day-photo-head"><Avatar src={user.avatar} userId={user.id} alt={user.name} size={82} fallbackArtwork="simple-face" /></span>
          <span className="day-stick-wave" />
        </div>
        <div className="chat-day-title"><h2>How was<br />your <span>day?</span></h2></div>
      </div>
      <div className="day-mood-choices" role="group" aria-label="Choose how your day felt">
        {moods.map(value => <button key={value} type="button" aria-pressed={mood === value} onClick={() => choose(value)}><MoodFace mood={value} /><span>{value}</span></button>)}
      </div>
      {finished ? <div className="day-local-result" role="status"><Check size={16} /><span>Preview saved · {audienceName}</span><button type="button" onClick={() => setModal(true)}>Edit</button></div> : <div className="day-scene-footer"><button type="button" onClick={onDismiss}>Not tonight</button></div>}
    </section>}
    {showModal && typeof document !== "undefined" && createPortal(<div className="day-modal-layer">
      <div className="app-modal-backdrop day-modal-backdrop" onClick={() => setModal(false)} aria-hidden="true" />
      <div className="day-modal" ref={dialog} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
        <div className="day-modal-handle" />
        <header className="day-modal-header"><button ref={closeButton} className="day-close" type="button" onClick={() => setModal(false)} aria-label="Close day update"><X size={20} /></button></header>
        <form onSubmit={event => { event.preventDefault(); if (valid) { setFinished(true); setModal(false); } }}>
          <div className="day-modal-intro"><div><h2 id={`${id}-title`}>A <span>{mood?.toLowerCase()}</span> kind<br />of day.</h2></div><span className="day-selected-face"><MoodFace mood={mood || "Mixed"} /></span></div>
          <label className="day-note-label" htmlFor={`${id}-note`}>Want to tell the story?</label>
          <textarea id={`${id}-note`} value={note} onChange={event => setNote(event.target.value)} maxLength={280} rows={3} placeholder="The good bit. The weird bit. Whatever stayed with you." />
          <fieldset className="day-audience"><legend>Who gets the short version?</legend><div className="day-audience-options">
            {([{ key: "private", title: "Just me", Icon: LockKeyhole }, { key: "circle", title: "My Circle", Icon: Users }, { key: "friends", title: "Friends", Icon: MessageCircle }] as const).map(({ key, title, Icon }) => <button key={key} type="button" disabled={key === "circle" && !circleName} aria-pressed={audience === key} onClick={() => setAudience(key)}><Icon size={18} /><span>{title}</span>{audience === key && <Check className="day-audience-check" size={12} />}</button>)}
          </div></fieldset>
          {audience === "friends" && <fieldset className="day-friend-picker"><legend>Choose your people <ChevronDown size={13} /></legend>{friends.length ? <div>{friends.map(friend => <label key={friend.id}><Avatar src={friend.avatar} userId={friend.id} alt={friend.name} size={28} /><span>{friend.name}</span><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => setSelected(current => current.includes(friend.id) ? current.filter(value => value !== friend.id) : [...current, friend.id])} /></label>)}</div> : <p>No friends yet.</p>}</fieldset>}
          {audience !== "private" && <label className="day-chat-permission"><span className="day-chat-symbol"><MessageCircle size={20} /></span><span><strong>Open to a chat</strong></span><input type="checkbox" role="switch" checked={openToChat} onChange={event => setOpenToChat(event.target.checked)} aria-label="Open to a chat" /></label>}
          <div className="day-modal-bottom"><button className="day-save-preview" type="submit" disabled={!valid}>Preview my update <ArrowUpRight size={19} /></button></div>
        </form>
      </div>
    </div>, document.body)}
  </div>;
}
