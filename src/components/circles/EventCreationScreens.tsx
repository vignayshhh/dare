"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, ImagePlus, LockKeyhole, MapPin, Users, X } from "lucide-react";
import type { Circle } from "@/middleware/services/circles.service";
import type { CircleEventSummary } from "@/backend/types/circleEvents";
import "./events-premium.css";

export const DEFAULT_EVENT_PHOTO = "/images/events/rooftop.jpg";

type Props = {
  circle: Circle;
  name: string; setName: (value: string) => void;
  date: string; setDate: (value: string) => void;
  time: string; setTime: (value: string) => void;
  endTime: string; setEndTime: (value: string) => void;
  endDate: string; setEndDate: (value: string) => void;
  location: string; setLocation: (value: string) => void;
  description: string; setDescription: (value: string) => void;
  eventType: CircleEventSummary["eventType"]; setEventType: (value: CircleEventSummary["eventType"]) => void;
  coverFile: File | null; setCoverFile: (value: File | null) => void;
  reviewing: boolean; setReviewing: (value: boolean) => void;
  busy: boolean; error: string;
  onBack: () => void;
  onReview: (event: FormEvent) => void;
  onCreate: () => void;
};

export function EventCreationScreens(p: Props) {
  const [cover, setCover] = useState(DEFAULT_EVENT_PHOTO);
  useEffect(() => {
    if (!p.coverFile) { setCover(DEFAULT_EVENT_PHOTO); return; }
    const url = URL.createObjectURL(p.coverFile);
    setCover(url);
    return () => URL.revokeObjectURL(url);
  }, [p.coverFile]);
  const edit = () => p.setReviewing(false);
  const when = p.date ? new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date(`${p.date}T12:00`)) : "Choose date";

  if (p.reviewing) return <section className="events-design event-review-page" role="dialog" aria-modal="true" aria-label="Review Event">
    <div className="event-review-hero">
      <img src={cover} alt="Event cover preview" />
      <div className="event-photo-shade" />
      <header className="event-page-bar"><button type="button" onClick={edit} disabled={p.busy} aria-label="Back to event details"><ArrowLeft /></button><span>Review event</span></header>
      <div className="event-review-title"><h1>{p.name}</h1><p>{when} · {p.time || "12:00"}</p>{p.location && <p><MapPin size={18} /> {p.location}</p>}</div>
    </div>
    <div className="event-form-body">
      <div className="event-review-row"><span className="event-field-icon mint"><Users /></span><div><strong>{p.circle.members.length} Circle members invited</strong><p>{p.circle.name}</p><div className="event-member-stack">{p.circle.members.slice(0, 5).map(member => <span key={member.id} title={member.name}>{member.avatar ? <img src={member.avatar} alt={member.name} /> : member.name.slice(0, 1)}</span>)}</div></div></div>
      <div className="event-review-row"><span className="event-field-icon butter"><CalendarDays /></span><div><strong>{when}</strong><p>{p.time || "12:00"}{p.endTime && ` – ${p.endDate && p.endDate !== p.date ? `${p.endDate} · ` : ""}${p.endTime}`}</p><p>{Intl.DateTimeFormat().resolvedOptions().timeZone}</p></div><button type="button" onClick={edit} disabled={p.busy}>Edit</button></div>
      <div className="event-review-row"><span className="event-field-icon pink"><MapPin /></span><div><strong>{p.location || "Place to be decided"}</strong><p>{p.eventType}</p></div><button type="button" onClick={edit} disabled={p.busy}>Edit</button></div>
      <div className="event-review-row"><span className="event-field-icon"><LockKeyhole /></span><div><strong>Only your Circle</strong><p>Visible to members of {p.circle.name}.</p></div></div>
      {p.description && <p className="event-description">{p.description}</p>}
      {p.error && <p className="event-error" role="alert">{p.error}</p>}
      <button type="button" className="event-primary" disabled={p.busy} onClick={p.onCreate}>{p.busy ? "Creating…" : "Create Event"}<ArrowRight size={20} /></button>
      {p.busy && <p role="status" className="event-form-note">Bringing your plan to life…</p>}
      <button type="button" className="event-text-button" disabled={p.busy} onClick={edit}>Edit details</button>
    </div>
  </section>;

  return <form className="events-design event-create-page" onSubmit={p.onReview}>
    <header className="event-page-bar"><button type="button" onClick={p.onBack} aria-label="Back to Events"><ArrowLeft /></button><span>Create an Event</span><span className="event-wordmark">DARE</span></header>
    <div className="event-form-body">
      <h1>Make a plan.</h1><p className="event-intro">Bring your people together.</p>
      <div className="event-cover-editor"><img src={cover} alt={p.coverFile ? "Selected event cover" : "Default rooftop celebration cover"} /><label><ImagePlus size={18} /> {p.coverFile ? "Change cover" : "Upload cover"}<input type="file" accept="image/*" aria-label="Upload cover" onChange={e => p.setCoverFile(e.target.files?.[0] || null)} /></label>{p.coverFile && <button className="event-cover-remove" type="button" onClick={() => p.setCoverFile(null)} aria-label="Remove cover"><X size={16} /></button>}</div>
      <label className="event-form-field"><span className="event-field-icon pink"><CalendarDays /></span><span><span>Event name</span><input required maxLength={120} aria-label="Event name" placeholder="Give it a name" value={p.name} onChange={e => p.setName(e.target.value)} /></span></label>
      <label className="event-form-field"><span className="event-field-icon mint"><CalendarDays /></span><span><span>Date</span><input required type="date" aria-label="Start date" value={p.date} onChange={e => p.setDate(e.target.value)} /></span></label>
      <div className="event-field-pair"><label className="event-form-field"><span className="event-field-icon butter"><Clock3 /></span><span><span>Start time</span><input type="time" aria-label="Start time" value={p.time || "12:00"} onChange={e => p.setTime(e.target.value)} /></span></label><label className="event-form-field"><span className="event-field-icon"><Clock3 /></span><span><span>End time · optional</span><input type="time" aria-label="End time" value={p.endTime} onChange={e => p.setEndTime(e.target.value)} /></span></label></div>
      {p.endTime && <label className="event-form-field"><span className="event-field-icon"><CalendarDays /></span><span><span>End date</span><input type="date" aria-label="End date" min={p.date} value={p.endDate || p.date} onChange={e => p.setEndDate(e.target.value)} /></span></label>}
      <label className="event-form-field"><span className="event-field-icon pink"><MapPin /></span><span><span>Place · optional</span><input aria-label="Location" placeholder="Where’s it happening?" value={p.location} onChange={e => p.setLocation(e.target.value)} /></span></label>
      <label className="event-form-field"><span className="event-field-icon butter"><CalendarDays /></span><span><span>What’s the occasion?</span><select aria-label="Event type" value={p.eventType} onChange={e => p.setEventType(e.target.value as Props["eventType"])}><option value="other">Just because</option><option value="birthday">Birthday</option><option value="hangout">Hangout</option><option value="trip">Trip</option><option value="party">Party</option></select></span></label>
      <label className="event-form-field"><span><span>The plan · optional</span><textarea aria-label="Description" placeholder="What should your people know?" maxLength={2000} value={p.description} onChange={e => p.setDescription(e.target.value)} /></span></label>
      <div className="event-form-field"><span className="event-field-icon mint"><Users /></span><span><span>Circle</span><strong>{p.circle.name}</strong></span><small>{p.circle.members.length} members</small></div>
      {p.error && <p role="alert" className="event-error">{p.error}</p>}
      <button className="event-primary" disabled={p.busy}>Review Event <ArrowRight size={20} /></button>
    </div>
  </form>;
}
