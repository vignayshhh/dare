"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, Plus } from "lucide-react";
import type { CircleEventSummary } from "@/backend/types/circleEvents";
import { activityInvolvement, type PreviewActivity } from "./groupHubPreviewActivities";
import "./group-hub-calendar.css";

const assets: Record<string, string> = {
  "preview-cat": "/images/friend-circle-previews/mira.webp",
  "preview-bday": "/images/events/during-cake.jpg",
  "preview-marina": "/images/friend-circle-previews/memory-rooftop.webp",
  "preview-pondy": "/images/friend-circle-previews/upcoming-rooftop.webp",
  "preview-fest": "/images/events/during-dance.jpg",
  "preview-shravan": "/images/friend-circle-previews/college-gig-friends.png",
  "preview-ananya": "/images/friend-circle-previews/tara.webp",
  "preview-goa": "/images/friend-circle-previews/memory-afterhours.webp",
};
const photo = (event: CircleEventSummary) => assets[event.id] || (event.coverAssetId?.startsWith("/") || event.coverAssetId?.startsWith("https://") ? event.coverAssetId : null) || "/images/friend-circle-previews/upcoming-rooftop.webp";
const sameDay = (left: Date, right: Date) => left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
const time = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value)) : "Time to be decided";
const eventAction = (event: CircleEventSummary): { kind: "dare" | "prediction" | "deal"; label: string } | null => {
  const name = event.name.toLowerCase();
  if (event.eventType === "birthday" || /birthday/.test(name)) return { kind: "dare", label: "Start a birthday dare" };
  if (/fest|party/.test(name)) return { kind: "dare", label: "Start a dare for this event" };
  if (event.eventType === "trip" || /trip|weekend|stay/.test(name)) return { kind: "deal", label: "Make a trip deal" };
  if (/performance|gig/.test(name)) return { kind: "prediction", label: "Predict the performance" };
  if (/exam|test|interview|placement/.test(name)) return { kind: "prediction", label: "Predict the outcome" };
  return null;
};
const activityTitle = (activity: PreviewActivity) => {
  if (!activity.highlight || !activity.title.includes(activity.highlight)) return activity.title;
  const [before, after] = activity.title.split(activity.highlight);
  return <>{before}<mark>{activity.highlight}</mark>{after}</>;
};

export function GroupHubHeader({ onBack }: { onBack: () => void }) {
  return <header className="gh-cal-header"><button onClick={onBack} aria-label="Back to group chat"><ArrowLeft size={23} /></button><span className="gh-cal-brand-mark" aria-hidden="true" /><h1>Our Circle</h1></header>;
}

export function GroupHubCalendar({ events, activities, onBack, onActivity, onOpenActivity, onCreateEvent, onCreateActivity, onOpenEvent }: { events: CircleEventSummary[]; activities: PreviewActivity[]; onBack: () => void; onActivity: () => void; onOpenActivity: (id: string) => void; onCreateEvent: () => void; onCreateActivity: (kind: "dare" | "prediction" | "deal", event: CircleEventSummary) => void; onOpenEvent: (event: CircleEventSummary) => void }) {
  const upcoming = useMemo(() => events.filter(e => e.schedule.startsAt && e.lifecycle !== "cancelled" && Date.parse(e.schedule.startsAt) >= Date.now()).sort((a, b) => Date.parse(a.schedule.startsAt!) - Date.parse(b.schedule.startsAt!)), [events]);
  const [selected, setSelected] = useState<Date | null>(null);
  const [month, setMonth] = useState(() => new Date());
  const [previewEvent, setPreviewEvent] = useState<CircleEventSummary | null>(null);
  const openEvent = (event: CircleEventSummary) => event.id.startsWith("preview-") ? setPreviewEvent(event) : onOpenEvent(event);
  useEffect(() => { if (!selected && upcoming[0]?.schedule.startsAt) { const featured = upcoming.find(event => activities.some(activity => activity.calendarDate && sameDay(activity.calendarDate, new Date(event.schedule.startsAt!)))) || upcoming[0]; const date = new Date(featured.schedule.startsAt!); setSelected(date); setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); } }, [selected, upcoming, activities]);
  const selectedDate = selected || new Date();
  const selectedEvents = events.filter(e => e.schedule.startsAt && sameDay(new Date(e.schedule.startsAt), selectedDate));
  const selectedActivities = activities.filter(activity => activity.calendarDate && sameDay(activity.calendarDate, selectedDate));
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const offset = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  return <main className="gh-calendar-screen" aria-label="Our Circle calendar">
    <GroupHubHeader onBack={onBack} />
    <nav className="gh-cal-tabs" aria-label="Group Hub views"><button className="is-active" aria-current="page">Calendar</button><button onClick={onActivity}>Activity</button></nav>
    <section className="gh-cal-month"><div className="gh-cal-month-heading"><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><ArrowLeft size={20} /></button><h2 aria-label={new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(month)}>{new Intl.DateTimeFormat(undefined, { month: "long" }).format(month)}</h2><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><ArrowRight size={20} /></button></div><div className="gh-cal-grid">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => <span className="gh-cal-weekday" key={day}>{day}</span>)}{Array.from({ length: offset }, (_, i) => <span className="gh-cal-blank" key={`blank-${i}`} />)}{Array.from({ length: days }, (_, i) => {
      const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
      const dayEvents = events.filter(event => event.schedule.startsAt && sameDay(new Date(event.schedule.startsAt), date));
      const dayActivities = activities.filter(activity => activity.calendarDate && sameDay(activity.calendarDate, date));
      const event = dayEvents[0];
      const activity = dayActivities[0];
      const selectedDay = sameDay(date, selectedDate);
      const label = new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(date);
      return <button key={i} className={`gh-cal-day${event ? " has-event" : ""}${activity ? " has-activity" : ""}${selectedDay ? " is-selected" : ""}`} onClick={() => setSelected(date)} aria-label={`${label}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length > 1 ? "s" : ""}` : ""}${dayActivities.length ? `, ${dayActivities.map(item => item.title).join(", ")}` : ""}`} aria-pressed={selectedDay}>
        {event ? <img src={photo(event)} alt="" /> : <span>{i + 1}</span>}
      </button>;
    })}</div></section>
    <section className="gh-cal-agenda">
      <div className="gh-cal-agenda-heading"><h2>{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" }).format(selectedDate)}</h2><button onClick={onCreateEvent} aria-label="Add event on selected date"><Plus size={20} /></button></div>
      {selectedEvents.length || selectedActivities.length ? <>
        {selectedEvents.map(event => {
          const action = eventAction(event);
          return <div className="gh-cal-event-stack" key={event.id}>
            <button className="gh-cal-event" onClick={() => openEvent(event)}><img src={photo(event)} alt="" /><span className="gh-cal-event-shade" /><span className="gh-cal-event-content"><strong>{event.name}</strong><span className="gh-cal-event-meta"><span>{time(event.schedule.startsAt)}</span>{event.location && <><i aria-hidden="true">&middot;</i><span className="gh-cal-event-location">{event.location}</span></>}</span></span></button>
            {action && <button className={`gh-cal-create-activity kind-${action.kind}`} onClick={() => onCreateActivity(action.kind, event)}><span>{action.label}</span><ArrowRight size={19} /></button>}
          </div>;
        })}
        {selectedActivities.map(activity => <button key={activity.id} className={`gh-cal-activity kind-${activity.kind.toLowerCase().replaceAll(" ", "-")}`} onClick={() => onOpenActivity(activity.id)}><span className="gh-cal-activity-type"><span>{activity.kind.toUpperCase()}</span><i aria-hidden="true">·</i><span>{(activity.displayStatus || activity.status).toUpperCase()}</span></span><strong>{activityTitle(activity)}</strong><span className="gh-cal-activity-meta">{activity.calendarMeta || `${activityInvolvement(activity)}${activity.timing ? ` · ${activity.timing}` : ""}`}</span><ChevronRight className="gh-cal-activity-arrow" size={19} /></button>)}
      </> : <div className="gh-cal-empty">Nothing planned for this date yet.<button onClick={onCreateEvent}>Add a moment <ArrowRight size={16} /></button></div>}
    </section>
    {previewEvent && <div className="gh-cal-modal-backdrop" onClick={() => setPreviewEvent(null)}><section className="gh-cal-modal" role="dialog" aria-modal="true" aria-label={previewEvent.name} onClick={e => e.stopPropagation()}><img src={photo(previewEvent)} alt="" /><small>{previewEvent.eventType.toUpperCase()}</small><h2>{previewEvent.name}</h2><p>{previewEvent.schedule.startsAt && new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" }).format(new Date(previewEvent.schedule.startsAt))}</p><p>{previewEvent.location}</p><button onClick={() => setPreviewEvent(null)}>Back to calendar</button></section></div>}
  </main>;
}




