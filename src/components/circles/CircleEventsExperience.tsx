"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Camera, Check, ChevronRight, Clock3, ImagePlus, MapPin, MoreHorizontal, Plus, Share2, Sparkles, Users, X } from "lucide-react";
import { circlesService, type Circle, type CircleMemory } from "@/middleware/services/circles.service";
import { circleEventsService } from "@/middleware/services/circle-events.service";
import type { CircleEventSummary, EventActivity, EventAttendance, EventHistoryEntry } from "@/backend/types/circleEvents";
import { setActiveEventId } from "@/lib/circleContext";
import { createEventMediaPreview, uploadEventMedia, type EventMediaKind } from "@/lib/eventMedia";
import { EventVoiceRecorder, type EventVoiceRecording } from "@/components/circles/EventVoiceRecorder";
import { EventAfterExperience } from "./EventAfterExperience";
import { isEventMockMode, mockMemories } from "@/lib/eventMocks";
import { eventCreationError, validateEventSchedule } from "@/lib/eventCreation";
import "./events-premium.css";
import { EventCreationScreens, DEFAULT_EVENT_PHOTO } from "./EventCreationScreens";
import "./event-chapters.css";
import "./event-mobile.css";
import { EventWrapup } from "./EventWrapup";
import { EventDialogPortal } from "./EventDialogPortal";
import { EventMomentReplies } from "./EventMomentReplies";
import { Mic, Zap, Telescope, MessageCircle, Play, Handshake } from "lucide-react";

type Chapter = "before" | "during" | "after";
type Rsvp = "going" | "maybe" | "not_going" | "no_response";
type UiEvent = CircleEventSummary & { startsAt: string | null; completedAt: string | null };
type AttendanceRow = EventAttendance & { user_id?: string };

const toUiEvent = (event: CircleEventSummary): UiEvent => ({ ...event, startsAt: event.schedule.startsAt, completedAt: event.completedAt });
const formatSchedule = (value: string | null, timezone?: string) => value ? new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true, ...(timezone ? { timeZone: timezone } : {}) }).format(new Date(value)) : "New date to be announced";
const eventChapter = (event: UiEvent): Chapter => event.lifecycle === "completed" ? "after" : event.lifecycle === "live" ? "during" : "before";
const statusLabel = (event: UiEvent) => {
  if (event.lifecycle === "cancelled") return "EVENT CANCELLED";
  if (event.lifecycle === "postponed") return "POSTPONED · NEW DATE TO BE ANNOUNCED";
  if (event.lifecycle === "completed") return "EVENT COMPLETE";
  if (event.lifecycle === "live") return "SCHEDULED START REACHED · LIVE NOW";
  const days = event.startsAt ? Math.max(0, Math.ceil((Date.parse(event.startsAt) - Date.now()) / 86400000)) : null;
  return days === null ? "UPCOMING EVENT · DATE TBD" : `UPCOMING EVENT · ${days} ${days === 1 ? "DAY" : "DAYS"} LEFT`;
};

const coverUrlFor = (event: UiEvent) => {
  const id = event.coverAssetId || "";
  if (/^https:\/\//i.test(id)) return id;
  const mock: Record<string, string> = {
    "mock-cover-party": "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80",
    "mock-cover-live": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
    "mock-cover-memory": "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80",
    "mock-cover-showcase": "/images/events/during-party.jpg",
    "dare-default-event-cover": DEFAULT_EVENT_PHOTO,
  };
  return mock[id] || null;
};

function ActivityList({ activities, chapter, members, readiness, busy, error, onReadiness, onOpenActions }: { activities: EventActivity[]; chapter: Chapter; members: Circle["members"]; readiness: "ready" | "on_my_way" | null; busy: boolean; error: string; onReadiness: (value: "ready" | "on_my_way") => void; onOpenActions: () => void }) {
  const [viewing, setViewing] = useState<EventActivity | null>(null);
  const [liveIndex, setLiveIndex] = useState(0);
  const [showAllMoments, setShowAllMoments] = useState(false);
  useEffect(() => { if (!viewing) return; const close = (event: KeyboardEvent) => { if (event.key === "Escape") setViewing(null); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, [viewing]);
  const items = activities.filter((item) => item.chapter === chapter);
  const moments = items.filter((item) => ["moment", "voice", "photo", "video"].includes(item.activityKind));
  // Readiness and organizer confirmation are represented by the controls above
  // and should not duplicate themselves as profile activity cards below.
  const threads = items.filter((item) => !moments.includes(item) && !["readiness", "ready", "on_my_way", "confirm", "confirmed"].includes(item.activityKind));
  const dareThreads = threads.filter((item) => item.activityKind === "dare");
  const textThreads = threads.filter((item) => item.activityKind !== "dare");
  const title = (item: EventActivity) => String(item.metadata.title || item.metadata.caption || item.activityKind.replaceAll("_", " "));
  const author = (item: EventActivity) => members.find((member) => member.id === item.actorId)?.name || String(item.metadata.authorName || "Circle member");
  const media = (item: EventActivity, expanded = false) => {
    const url = typeof item.metadata.mediaUrl === "string" ? item.metadata.mediaUrl : null;
    if (!url) return null;
    const type = String(item.metadata.mediaType || "");
    if (type.startsWith("audio") || item.activityKind === "voice") return <audio controls preload="metadata" src={url} aria-label={title(item)} />;
    if (type.startsWith("video")) return <video controls playsInline preload="metadata" src={url} aria-label={title(item)} />;
    return expanded ? <img src={url} alt={title(item)} /> : <button type="button" className="chapter-photo-button" onClick={() => setViewing(item)} aria-label={`Open ${title(item)}`}><img src={url} alt={title(item)} loading="lazy" /></button>;
  };
  const upload = <label className="chapter-upload"><ImagePlus size={22} /><span>Add moment</span><input disabled={busy} aria-label="Add a photo or video" type="file" accept="image/*,video/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) window.dispatchEvent(new CustomEvent("dare-event-media-selected", { detail: file })); event.currentTarget.value = ""; }} /></label>;
  useEffect(() => {
    if (chapter !== "during" || showAllMoments || moments.length < 2) return;
    const timer = window.setInterval(() => setLiveIndex((index) => (index + 1) % moments.length), 3800);
    return () => window.clearInterval(timer);
  }, [chapter, moments.length, showAllMoments]);
  const momentCard = (item: EventActivity) => <article key={item.id} className={`chapter-moment ${item.activityKind === "voice" ? "chapter-moment--voice" : ""}`}>{media(item)}<div className="chapter-moment-caption"><h3>{title(item)}</h3><p>{author(item)} <span>· {new Date(item.occurredAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span></p></div></article>;
  const threadCard = (item: EventActivity) => {
    const completedDare = item.activityKind === "dare" && (item.metadata.result === "completed" || item.metadata.status === "completed" || item.metadata.status === "resolved" || item.metadata.resolved === true);
    return <article key={item.id} className={`chapter-thread chapter-thread--${item.activityKind} ${completedDare ? "chapter-thread--completed" : ""}`}>{completedDare && media(item)}<div className="chapter-thread-body"><header><span className="chapter-kind">{completedDare ? <Check size={22} /> : <Sparkles size={22} />}{item.activityKind.replaceAll("_", " ")}{completedDare ? " completed" : ""}</span><span className="chapter-author">{author(item)}</span></header><h3>{title(item)}</h3>{(item.metadata.body || item.metadata.reason) ? <p>{String(item.metadata.body || item.metadata.reason)}</p> : null}{!completedDare && media(item)}{typeof item.metadata.status === "string" && <p className="chapter-thread-status">{item.metadata.status.replaceAll("_", " ")}</p>}</div></article>;
  };
  return <div className={`chapter-story chapter-story--${chapter}`}>
    <header className="chapter-section-heading"><div><h2>{chapter === "before" ? "Getting ready" : "Right now"}</h2></div>{chapter === "during" && moments.length > 1 && <button type="button" className="chapter-view-all" onClick={() => setShowAllMoments((value) => !value)}>{showAllMoments ? "Show carousel" : "View all"}</button>}</header>
    {chapter === "before" ? <div className="chapter-prep-strip">{moments.map(momentCard)}{upload}</div> : <>
      {showAllMoments ? <div className="chapter-live-moments chapter-live-moments--all">{moments.map(momentCard)}</div> : moments.length ? <div className="chapter-live-carousel" aria-live="polite">{momentCard(moments[Math.min(liveIndex, moments.length - 1)])}<div className="chapter-live-dots" aria-label={`${liveIndex + 1} of ${moments.length}`}>{moments.map((item, index) => <button key={item.id} type="button" aria-label={`Show live moment ${index + 1}`} aria-current={index === liveIndex ? "true" : undefined} onClick={() => setLiveIndex(index)} />)}</div></div> : null}
      {upload}
    </>}
    {chapter === "before" && <div className="chapter-readiness">{(["ready", "on_my_way"] as const).map((value) => <button key={value} type="button" disabled={busy} aria-pressed={readiness === value} onClick={() => onReadiness(value)}>{value === "ready" ? <Check size={18} /> : <MapPin size={18} />}{value === "ready" ? "I'm ready" : "On my way"}</button>)}</div>}
    
    <header className="chapter-section-heading"><div><h2>{chapter === "before" ? "The build-up" : "Dares happening now"}</h2></div></header>
    <button type="button" onClick={onOpenActions} className="event-add-story event-party-action chapter-build-up-action chapter-build-up-action--cinematic">
      <img src={chapter === "before" ? "/images/events/before-venue.jpg" : "/images/events/during-party.jpg"} alt={chapter === "before" ? "Friends preparing for the Event" : "Friends together during the Event"} />
      <span className="chapter-build-up-shade" />
      <span className="chapter-build-up-copy"><em>{chapter === "before" ? "Build the story" : "Live chapter"}</em><strong>{chapter === "before" ? "Start the fun" : "Add to the night"}</strong><small>{chapter === "before" ? "Dares, truths, predictions and plans" : "Give the Circle its next story"}</small></span>
      <span className="chapter-build-up-arrow"><ChevronRight size={21} /></span>
    </button>
    {chapter === "during" && <div className="chapter-threads chapter-dare-threads">{dareThreads.map(threadCard)}</div>}
    {chapter === "during" && textThreads.length > 0 && <header className="chapter-section-heading chapter-text-heading"><div><h2>From the group</h2><p>Truths, predictions, rumours and promises</p></div></header>}
    <div className="chapter-threads">{(chapter === "during" ? textThreads : threads).map(threadCard)}</div>
    <div className="chapter-voice"><span>Say it in your own voice</span><EventVoiceRecorder disabled={busy} onRecorded={(recording) => window.dispatchEvent(new CustomEvent("dare-event-voice-recorded", { detail: recording }))} /></div>
    {viewing && <EventDialogPortal onClose={() => setViewing(null)}><div className="chapter-viewer-backdrop" onClick={() => setViewing(null)}><section role="dialog" aria-modal="true" aria-label={title(viewing)} className="chapter-viewer" onClick={(event) => event.stopPropagation()}><button type="button" className="chapter-viewer-close" onClick={() => setViewing(null)} aria-label="Close moment"><X size={22} /></button>{media(viewing, true)}<h2>{title(viewing)}</h2><p>{author(viewing)}</p><EventMomentReplies activities={activities} momentId={viewing.id} sourceId={viewing.sourceId} members={members} busy={busy} error={error} /></section></div></EventDialogPortal>}
  </div>;
}

function AttendancePanel({ attendance, members, isOrganizer, onEditDetails, onTransfer }: { attendance: AttendanceRow[]; members: Circle["members"]; isOrganizer: boolean; onEditDetails: () => void; onTransfer: () => void }) {
  const groups: Array<{ key: Rsvp; label: string }> = [{ key: "going", label: "Going" }, { key: "maybe", label: "Maybe" }, { key: "not_going", label: "Not going" }, { key: "no_response", label: "Yet to reply" }];
  return <details className="chapter-management"><summary><span><Users size={19} />Who's in?</span><span>{attendance.filter((row) => row.response === "going").length} going <ChevronRight size={16} /></span></summary><div className="chapter-attendance-groups">{groups.map((group) => <section key={group.key}><h4>{group.label}<span>{attendance.filter((row) => row.response === group.key).length}</span></h4>{attendance.filter((row) => row.response === group.key).map((row, index) => <p key={row.user_id || index}>{members.find((member) => member.id === row.user_id)?.name || "Circle member"}{row.readiness && <small>{row.readiness === "ready" ? "Ready" : "On my way"}</small>}</p>)}</section>)}</div>{isOrganizer && <div className="chapter-manager-actions"><button type="button" onClick={onEditDetails}>Edit details</button><button type="button" onClick={onTransfer}>Transfer organizer</button></div>}</details>;
}

export function CircleEventsExperience({ circle, userId, onBack, onCreatePost, onCreateDare, onCreateInteraction, initialEventId, initialChapter, initialCreate = false }: { circle: Circle; userId: string; onBack: () => void; onCreatePost?: (...args: any[]) => void; onCreateDare?: (...args: any[]) => void; onCreateInteraction?: (kind: "truth" | "prediction" | "rumour" | "deal" | "promise", eventId: string) => void; initialEventId?: string | null; initialChapter?: Chapter; initialCreate?: boolean }) {
  const [events, setEvents] = useState<UiEvent[]>([]);
  const [memories, setMemories] = useState<CircleMemory[]>([]);
  const [eventMemories, setEventMemories] = useState<CircleMemory[]>([]);
  const [selected, setSelected] = useState<UiEvent | null>(null);
  const [chapter, setChapter] = useState<Chapter>(initialChapter || "before");
  const [activities, setActivities] = useState<EventActivity[]>([]);
  const [history, setHistory] = useState<EventHistoryEntry[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [rsvp, setRsvp] = useState<Rsvp>("no_response");
  const [readiness, setReadiness] = useState<"ready" | "on_my_way" | null>(null);
  const [filter, setFilter] = useState<"all" | "upcoming">("all");
  const [creating, setCreating] = useState(initialCreate);
  const [reviewing, setReviewing] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferMemberId, setTransferMemberId] = useState("");
  const [requestSent, setRequestSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [eventType, setEventType] = useState<CircleEventSummary["eventType"]>("other");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [pendingMedia, setPendingMedia] = useState<{ file: File; preview: Awaited<ReturnType<typeof createEventMediaPreview>> } | null>(null);
  const [caption, setCaption] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const [openingRoute, setOpeningRoute] = useState(Boolean(initialEventId));
  const [routeError, setRouteError] = useState("");
  const [routeAttempt, setRouteAttempt] = useState(0);
  const selectedEventRef = useRef<string | null>(null);
  // These are separate screens inside the app's scroll host. Each starts at its
  // own header rather than inheriting the previous form's submit-button offset.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let element: HTMLElement | null = document.querySelector(".events-design");
      while (element) {
        if (element.scrollTop) element.scrollTop = 0;
        element = element.parentElement;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [selected?.id, creating, reviewing]);
  const detailRequestRef = useRef(0);

  const applyDetail = useCallback((detail: Awaited<ReturnType<typeof circleEventsService.get>>) => {
    setActivities(detail.activities || []);
    setHistory(detail.history || []);
    setAttendance((detail.attendance || []) as AttendanceRow[]);
    const mine = ((detail.attendance || []) as AttendanceRow[]).find((row) => row.user_id === userId);
    setRsvp(mine?.response || "no_response");
    setReadiness(mine?.readiness || null);
  }, [userId]);

  const load = useCallback(async () => {
    const list = await circleEventsService.list(circle.id);
    setEvents(list.map(toUiEvent));
  }, [circle.id]);

  useEffect(() => { let alive = true; load().catch((e) => alive && setError(e instanceof Error ? e.message : "Could not load Events.")); return () => { alive = false; }; }, [load]);

  // Memories are supplementary: a failure must not block opening an Event.
  useEffect(() => {
    let alive = true;
    const eventId = selected?.id;
    const request = isEventMockMode() ? Promise.resolve(mockMemories) : circlesService.memories(circle.id, eventId);
    void request.then((items) => {
      if (!alive) return;
      if (eventId) setEventMemories(items); else setMemories(items);
    }).catch(() => {
      if (!alive) return;
      if (eventId) setEventMemories([]); else setMemories([]);
    });
    return () => { alive = false; };
  }, [circle.id, selected?.id]);

  // Resolve an Event card directly by ID, independently of the paginated list.
  useEffect(() => {
    if (!initialEventId) { setOpeningRoute(false); return; }
    let alive = true;
    setOpeningRoute(true);
    setRouteError("");
    selectedEventRef.current = initialEventId;
    const requestId = ++detailRequestRef.current;
    void circleEventsService.get(initialEventId, initialChapter === "after" ? undefined : initialChapter, circle.id).then((detail) => {
      if (!alive || selectedEventRef.current !== initialEventId || detailRequestRef.current !== requestId) return;
      const event = toUiEvent(detail.event);
      setSelected(event);
      setChapter(initialChapter || eventChapter(event));
      setActiveEventId(event.id);
      applyDetail(detail);
    }).catch((e) => {
      if (alive) setRouteError(e instanceof Error ? e.message : "Could not open this Event.");
    }).finally(() => { if (alive) setOpeningRoute(false); });
    return () => { alive = false; };
  }, [circle.id, initialEventId, initialChapter, routeAttempt, applyDetail]);

  const openEvent = (event: UiEvent, preferredChapter?: Chapter) => {
    selectedEventRef.current = event.id;
    setSelected(event);
    setChapter(preferredChapter || eventChapter(event));
    setActiveEventId(event.id);
    setOptionsOpen(false);
    setActivities([]); setHistory([]); setAttendance([]); setEventMemories([]);
    const nextChapter = preferredChapter || eventChapter(event);
    const requestId = ++detailRequestRef.current;
    void circleEventsService.get(event.id, nextChapter === "after" ? undefined : nextChapter, circle.id)
      .then((detail) => { if (selectedEventRef.current === event.id && detailRequestRef.current === requestId) { setSelected(toUiEvent(detail.event)); applyDetail(detail); } })
      .catch((e) => { if (selectedEventRef.current === event.id && detailRequestRef.current === requestId) setError(e instanceof Error ? e.message : "Could not load Event details."); });
  };
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(""); try { await fn(); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); } };
  const creationSchedule = () => {
    if (!name.trim() || !date) throw new Error("Add an Event name and date to continue.");
    if (name.trim().length > 120) throw new Error("Keep the Event name to 120 characters or fewer.");
    const start = `${date}T${time || "12:00"}`;
    const end = endTime ? `${endDate || date}T${endTime}` : null;
    const validationError = validateEventSchedule(start, end);
    if (validationError) throw new Error(validationError);
    return { startsAt: new Date(start).toISOString(), endsAt: end ? new Date(end).toISOString() : null };
  };
  const commitCreate = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    let coverTimeout: ReturnType<typeof setTimeout> | undefined;
    try {
      const { startsAt, endsAt } = creationSchedule();
      const coverAssetId = coverFile
        ? (isEventMockMode() ? "mock-cover-party" : (() => {
          const uploaded = Promise.race([
            uploadEventMedia(coverFile, userId),
            new Promise<never>((_, reject) => {
              coverTimeout = setTimeout(() => reject(new Error("Cover upload timed out. Try again or remove the cover to create your Event.")), 60_000);
            }),
          ]);
          return uploaded.then((asset) => asset.assetId || asset.url);
        })())
        : "dare-default-event-cover";
      const resolvedCoverAssetId = await coverAssetId;
      clearTimeout(coverTimeout);
      const created = await circleEventsService.create({ circleId: circle.id, name: name.trim(), description: description.trim(), startsAt, endsAt, location: location.trim() || null, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, eventType, coverAssetId: resolvedCoverAssetId });
      setCreating(false); setReviewing(false); setCoverFile(null); setName(""); setDate(""); setTime(""); setEndTime(""); setEndDate(""); setLocation(""); setDescription("");
      const fresh = toUiEvent(created); openEvent(fresh, "before");
      void load().catch(() => undefined);
    } catch (e) {
      setError(eventCreationError(e));
    } finally {
      clearTimeout(coverTimeout);
      setBusy(false);
    }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    try { creationSchedule(); setReviewing(true); }
    catch (e) { setError(eventCreationError(e)); }
  };  const transition = (action: string) => { if (!selected) return; let nextStartsAt: string | null | undefined; let nextReason = reason.trim(); if (action === "postpone") { if (selected.lifecycle === "live" && !window.confirm("This Event is live. Postponing will remove its live status and notify everyone. Continue?")) return; const replacement = window.prompt("New date and time (YYYY-MM-DD HH:MM), or leave blank to postpone without a date:", ""); nextReason = window.prompt("Reason (optional)", nextReason) || nextReason; if (replacement?.trim()) { const parsed = new Date(replacement.replace(" ", "T")); if (Number.isNaN(parsed.getTime())) { setError("Use the date format YYYY-MM-DD HH:MM."); return; } nextStartsAt = parsed.toISOString(); } else if (replacement === null) return; else nextStartsAt = null; } if (action === "cancel" && !window.confirm("Cancel this Event for everyone? The Event and its history will remain visible.")) return; void run(async () => { const eventId = selected.id; const requestId = ++detailRequestRef.current; const updated = await circleEventsService.transition(eventId, action, { expectedVersion: selected.version, reason: nextReason || undefined, startsAt: action === "postpone" ? nextStartsAt : undefined, endsAt: null }, circle.id); if (selectedEventRef.current !== eventId) return; setSelected(toUiEvent(updated)); setOptionsOpen(false); setReason(""); setNewDate(""); setNewTime(""); const nextChapter = action === "complete" ? "after" : chapter; if (action === "complete") setChapter("after"); const detail = await circleEventsService.get(eventId, nextChapter === "after" ? undefined : nextChapter, circle.id); if (selectedEventRef.current !== eventId || detailRequestRef.current !== requestId) return; setSelected(toUiEvent(detail.event)); applyDetail(detail); if (action === "complete") { const items = isEventMockMode() ? mockMemories : await circlesService.memories(circle.id, eventId); if (selectedEventRef.current === eventId && detailRequestRef.current === requestId) setEventMemories(items); } }); };
  const requestOrganizerRecovery = () => { if (!selected) return; const detail = window.prompt("Tell the Circle why the organizer is unavailable (optional):", ""); if (detail === null) return; void run(async () => { await circleEventsService.request(selected.id, "organizer_unavailable", detail.trim() || "Organizer unavailable; please help recover this Event.", circle.id); setRequestSent("Organizer recovery request sent to the Circle."); setOptionsOpen(false); }); };
  const transferOrganizer = () => { if (!selected || !transferMemberId || transferMemberId === selected.organizerId) return; const member = circle.members.find((item) => item.id === transferMemberId); if (!member) return; if (!window.confirm(`Make ${member.name} the organizer of this Event? They will manage schedule, confirmation, and completion.`)) return; void run(async () => { const updated = await circleEventsService.transition(selected.id, "transfer", { expectedVersion: selected.version, newOrganizer: member.id, reason: "Organizer transfer from Event Hub." }, circle.id); setSelected(toUiEvent(updated)); setTransferOpen(false); setTransferMemberId(""); setOptionsOpen(false); setRequestSent(`Organizer transferred to ${member.name}.`); }); };
  const editDetails = () => { if (!selected || !isOrganizer) return; const nextName = window.prompt("Event name", selected.name); if (nextName === null || !nextName.trim()) return; const nextLocation = window.prompt("Location (optional)", selected.location || ""); const nextDescription = window.prompt("Description (optional)", selected.description || ""); void run(async () => { const updated = await circleEventsService.updateDetails(selected.id, { name: nextName.trim(), location: nextLocation || null, description: nextDescription || "", coverAssetId: selected.coverAssetId }, circle.id); setSelected(toUiEvent(updated)); }); };
  const updateRsvp = (value: Rsvp) => { if (!selected) return; void run(async () => { await circleEventsService.rsvp(selected.id, value, selected.scheduleRevision, circle.id); setRsvp(value); }); };
  const editCover = async (file: File) => {
    if (!selected || busy) return;
    await run(async () => {
      let coverAssetId: string;
      if (isEventMockMode()) coverAssetId = URL.createObjectURL(file);
      else {
        const uploaded = await uploadEventMedia(file, userId);
        coverAssetId = uploaded.assetId || uploaded.url;
      }
      const updated = await circleEventsService.updateDetails(selected.id, { name: selected.name, description: selected.description, location: selected.location, coverAssetId }, circle.id);
      setSelected(toUiEvent(updated));
      setOptionsOpen(false);
    });
  };
  const updateReadiness = (value: "ready" | "on_my_way") => { if (!selected) return; void run(async () => { await circleEventsService.readiness(selected.id, value, selected.scheduleRevision, undefined, circle.id); setReadiness(value); }); };
  const requestScheduleConcern = () => { if (!selected) return; void run(async () => { await circleEventsService.request(selected.id, "schedule_concern", "Please confirm or update this Event plan.", circle.id); setRequestSent("Schedule concern sent to the organizer."); setOptionsOpen(false); }); };
  const selectMedia = async (file: File) => {
    try {
      setError("");
      const preview = await createEventMediaPreview(file);
      setPendingMedia({ file, preview });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare that media.");
    }
  };
  const publishMedia = async (kindOverride?: EventMediaKind, recording?: EventVoiceRecording, replyToId?: string) => {
    if (!selected) return;
    const file = recording?.file || pendingMedia?.file;
    if (!file) return;
    if (isEventMockMode()) {
      const kind = kindOverride === "audio" ? "voice" : (kindOverride || (pendingMedia?.preview.type === "video" ? "moment" : "moment"));
      const localUrl = recording ? URL.createObjectURL(recording.blob) : pendingMedia?.preview.url;
      const localActivity: EventActivity = { id: `mock-local-${Date.now()}`, eventId: selected.id, sourceKind: "event_media", sourceId: null, activityKind: kind, actorId: userId, chapter, scheduleRevision: selected.scheduleRevision, occurredAt: new Date().toISOString(), metadata: { mediaUrl: localUrl, mediaType: recording ? "audio" : pendingMedia?.preview.type || "image", caption: caption.trim() || "A new Event moment", durationSeconds: recording?.durationSeconds, replyToId } };
      setActivities((items) => [localActivity, ...items]); setPendingMedia(null); setCaption(""); return;
    }
    await run(async () => {
      const uploaded = await uploadEventMedia(file, userId);
      const activityKind = kindOverride === "audio" ? "voice" : (kindOverride || (uploaded.mediaKind === "audio" ? "voice" : "moment"));
      await circleEventsService.createActivity(selected.id, activityKind, "event_media", null, {
        mediaUrl: uploaded.url,
        mediaType: uploaded.mediaKind,
        contentType: uploaded.contentType,
        bucket: uploaded.bucket,
        objectPath: uploaded.objectPath,
        assetId: uploaded.assetId,
        caption: caption.trim() || undefined,
        durationSeconds: recording?.durationSeconds,
        replyToId,
      }, circle.id);
      const detail = await circleEventsService.get(selected.id, chapter === "after" ? undefined : chapter, circle.id);
      setActivities(detail.activities || []); setHistory(detail.history || []);
      setPendingMedia(null);
      setCaption("");
    });
  };
  const handleVoiceRecorded = (recording: EventVoiceRecording, replyToId?: string) => { void publishMedia("audio", recording, replyToId); };
  useEffect(() => {
    const media = (event: Event) => { const file = (event as CustomEvent<File>).detail; if (file) void selectMedia(file); };
    const voice = (event: Event) => { const detail = (event as CustomEvent<EventVoiceRecording | { recording: EventVoiceRecording; replyToId: string }>).detail; if (!detail) return; if ("recording" in detail) handleVoiceRecorded(detail.recording, detail.replyToId); else handleVoiceRecorded(detail); };
    window.addEventListener("dare-event-media-selected", media); window.addEventListener("dare-event-voice-recorded", voice);
    return () => { window.removeEventListener("dare-event-media-selected", media); window.removeEventListener("dare-event-voice-recorded", voice); };
  });
  const loadChapter = (nextChapter: Chapter) => {
    if (!selected) return;
    const eventId = selected.id;
    const requestId = ++detailRequestRef.current;
    setChapter(nextChapter);
    setError("");
    void Promise.all([
      circleEventsService.get(eventId, nextChapter === "after" ? undefined : nextChapter, circle.id),
      nextChapter === "after" ? (isEventMockMode() ? Promise.resolve(mockMemories) : circlesService.memories(circle.id, eventId).catch(() => eventMemories)) : Promise.resolve(eventMemories),
    ]).then(([detail, memoryList]) => {
      if (selectedEventRef.current !== eventId || detailRequestRef.current !== requestId) return;
      setSelected(toUiEvent(detail.event));
      applyDetail(detail);
      if (nextChapter === "after") setEventMemories(memoryList);
    }).catch((e) => {
      if (selectedEventRef.current === eventId && detailRequestRef.current === requestId) setError(e instanceof Error ? e.message : "Could not load Event activity.");
    });
  };
  const shareEventInvite = async () => { if (!selected || typeof window === "undefined") return; const url = `${window.location.origin}/events-preview?eventId=${encodeURIComponent(selected.id)}&circleId=${encodeURIComponent(circle.id)}`; const text = `Join ${selected.name} in ${circle.name} on Dare`; try { if (navigator.share) await navigator.share({ title: selected.name, text, url }); else await navigator.clipboard?.writeText(`${text}\n${url}`); setRequestSent("Circle invite link ready to share."); } catch { /* cancelled share */ } };
  const visibleEvents = useMemo(() => events.filter((event) => filter === "all" || event.lifecycle !== "completed"), [events, filter]);

  if (!selected && routeError) return <div className="min-h-full bg-[#090909] px-4 py-8 text-white"><div className="mx-auto max-w-[760px]"><button type="button" onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-[#a1a1aa]"><ArrowLeft size={18} /> Back to Circle</button><p role="alert">{routeError}</p><button type="button" onClick={() => setRouteAttempt((attempt) => attempt + 1)} className="mt-4 rounded-full bg-white px-5 py-3 font-bold text-black">Try again</button></div></div>;

  if (!selected && creating) return <EventCreationScreens
circle={circle} name={name} setName={setName} date={date} setDate={setDate} time={time} setTime={setTime}
endTime={endTime} setEndTime={setEndTime} endDate={endDate} setEndDate={setEndDate} location={location} setLocation={setLocation}
description={description} setDescription={setDescription} eventType={eventType} setEventType={setEventType}
coverFile={coverFile} setCoverFile={setCoverFile} reviewing={reviewing} setReviewing={setReviewing} busy={busy} error={error}
onBack={() => { setCreating(false); setReviewing(false); }} onReview={create} onCreate={() => void commitCreate()} />;
  if (!selected) return <main className="events-design event-discovery"><div className="event-discovery-inner">
<button type="button" className="event-back" onClick={onBack}><ArrowLeft size={20} />{circle.name}</button>
<div className="event-discovery-title"><div><p className="event-eyebrow">Events · Your Circle</p><h1 aria-label="Events">Plans worth keeping.</h1></div><button type="button" className="event-new-button" aria-label="Create Event" onClick={() => setCreating(true)}><Plus size={28} /></button></div>
<nav className="event-filter-row" aria-label="Filter Events">{(["all", "upcoming"] as const).map(value => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === "all" ? "All events" : "Upcoming"}</button>)}</nav>
{error && <p className="event-error" role="alert">{error}</p>}
{visibleEvents.length ? <div className="event-discovery-cards">{visibleEvents.map(event => <button type="button" className="event-discovery-card" key={event.id} onClick={() => openEvent(event)}>
<img src={coverUrlFor(event) || DEFAULT_EVENT_PHOTO} alt={event.name + " cover"} /><div className="event-card-status">{statusLabel(event)}</div><h2>{event.name}</h2><p>{formatSchedule(event.startsAt, event.schedule.timezone)}</p>{event.description && <p>{event.description}</p>}<div className="event-card-footer"><span>{circle.name}</span><span>Open the story <ChevronRight size={14} className="inline" /></span></div>
</button>)}</div> : <div className="event-empty"><img src={DEFAULT_EVENT_PHOTO} alt="Friends celebrating together" /><div><h2>Good friends.<br />Better plans.</h2><p>{filter === "upcoming" ? "No upcoming plans. Time to change that." : "Birthdays, late nights, tiny wins. Start your next story."}</p><button type="button" className="event-primary" onClick={() => setCreating(true)}>Create Event <Plus size={20} /></button></div></div>}
</div></main>;

  const isOrganizer = selected.organizerId === userId;
  const afterPhotos = [...new Set([...eventMemories.filter((item) => item.mediaUrl && (!item.mediaType || item.mediaType === "image")).map((item) => item.mediaUrl!), ...activities.filter((item) => typeof item.metadata.mediaUrl === "string" && (!item.metadata.mediaType || String(item.metadata.mediaType).startsWith("image"))).map((item) => String(item.metadata.mediaUrl))])].slice(0, 3);
  return <div className="events-design event-detail-screen" data-event-chapter={chapter}>
    <div className="event-detail-inner">
      <input ref={mediaInputRef} type="file" accept="image/*,video/*" className="hidden" aria-label="Choose an Event moment" onChange={(event) => { const file = event.target.files?.[0]; if (file) void selectMedia(file); event.currentTarget.value = ""; }} />
      <input ref={coverInputRef} type="file" accept="image/*" className="hidden" aria-label="Choose a new Event cover" onChange={(event) => { const file = event.target.files?.[0]; if (file) void editCover(file); event.currentTarget.value = ""; }} />
      <header className="event-detail-nav"><button type="button" onClick={() => { selectedEventRef.current = null; setSelected(null); setActiveEventId(null); }}><ArrowLeft size={21} /><span>{circle.name}</span></button></header>{optionsOpen && <EventDialogPortal onClose={() => setOptionsOpen(false)}><div className="event-action-backdrop" onClick={() => setOptionsOpen(false)}><section role="dialog" aria-modal="true" aria-label="Event options" className="event-action-sheet event-options-sheet" onClick={(e) => e.stopPropagation()}><header><h2>Event options</h2><button type="button" aria-label="Close Event options" onClick={() => setOptionsOpen(false)}><X size={22} /></button></header>
      {isOrganizer && <button type="button" disabled={busy} onClick={() => coverInputRef.current?.click()}><ImagePlus size={18} />Edit cover image</button>}
      <AttendancePanel attendance={attendance} members={circle.members} isOrganizer={isOrganizer} onEditDetails={() => { setOptionsOpen(false); editDetails(); }} onTransfer={() => { setOptionsOpen(false); setTransferOpen(true); }} />
      {selected.lifecycle !== "cancelled" && <details className="chapter-management"><summary><span>Your RSVP</span><span>{rsvp.replaceAll("_", " ")}<ChevronRight size={16} /></span></summary><label className="chapter-rsvp-label">Update your plan<select aria-label="Your RSVP" disabled={busy} value={rsvp} onChange={(event) => updateRsvp(event.target.value as Rsvp)}><option value="no_response">Not replied</option><option value="going">Going</option><option value="maybe">Maybe</option><option value="not_going">Not going</option></select></label></details>}
      <details className="chapter-management"><summary><span>Event history</span><span>{history.length} updates<ChevronRight size={16} /></span></summary><div className="chapter-history">{history.length ? history.map((entry) => <article key={entry.id}><h4>{entry.action.replaceAll("_", " ")}</h4><time>{new Date(entry.createdAt).toLocaleString()}</time>{entry.reason && <p>{entry.reason}</p>}</article>) : <p>Schedule changes and confirmations will appear here.</p>}</div></details>
{isOrganizer ? <><button type="button" onClick={() => void shareEventInvite()}><Share2 size={18} />Share Circle invite</button><button type="button" disabled={busy} onClick={() => transition("confirm")}>Confirm Event</button><button type="button" disabled={busy} onClick={() => transition("postpone")}>Postpone Event</button><button type="button" disabled={busy} onClick={() => transition("cancel")}>Cancel Event</button><button type="button" onClick={() => { setOptionsOpen(false); editDetails(); }}>Edit details</button><button type="button" onClick={() => { setOptionsOpen(false); setTransferOpen(true); }}>Transfer organizer</button></> : <><button type="button" disabled={busy} onClick={requestScheduleConcern}>Ask organizer to confirm</button><button type="button" disabled={busy} onClick={requestOrganizerRecovery}>Report unavailable organizer</button></>}{error && <p role="alert" className="chapter-error">{error}</p>}</section></div></EventDialogPortal>}
      <section className="event-detail-hero">
<button type="button" className="event-cover-options" aria-haspopup="dialog" aria-label="Event options" aria-expanded={optionsOpen} onClick={() => setOptionsOpen((value) => !value)}><MoreHorizontal size={24} /></button>
        {chapter === "after" && afterPhotos.length > 0 ? <div className="event-detail-collage">{afterPhotos.map((photo) => <img key={photo} src={photo} alt="Event memory" />)}</div> : (coverUrlFor(selected) ? <img className="event-detail-cover" src={coverUrlFor(selected)!} alt="" /> : <div className="event-detail-cover event-detail-cover--empty"><Camera size={64} /></div>)}
        <div className="event-detail-hero-copy"><h1>{selected.name}</h1><div className="event-detail-meta"><span><CalendarDays size={15} />{formatSchedule(selected.startsAt, selected.schedule.timezone)}</span>{selected.location && <span><MapPin size={15} />{selected.location}</span>}</div></div>
      </section>
      <nav className="event-chapter-tabs" aria-label="Event chapters">{(["before", "during", "after"] as const).map((item) => <button key={item} type="button" aria-current={chapter === item ? "page" : undefined} onClick={() => loadChapter(item)}>{item}</button>)}</nav>
      
      {chapter === "after" ? <EventAfterExperience event={selected} activities={activities} memories={eventMemories} members={circle.members} busy={busy || selected.lifecycle === "cancelled"} error={error} coverUrl={coverUrlFor(selected) || undefined} /> : <ActivityList activities={activities} chapter={chapter} members={circle.members} readiness={readiness} error={error} busy={busy || selected.lifecycle === "cancelled"} onReadiness={updateReadiness} onOpenActions={() => setActionSheetOpen(true)} />}
      {selected.description && <details className="chapter-management"><summary><span>About this Event</span><ChevronRight size={16} /></summary><p className="chapter-about">{selected.description}</p></details>}
      {chapter === "after" && isOrganizer && selected.lifecycle !== "completed" && selected.lifecycle !== "cancelled" && <EventWrapup event={selected} circleName={circle.name} coverUrl={coverUrlFor(selected) || undefined} busy={busy} error={error} onComplete={() => transition("complete")} />}
      {requestSent && <div className="chapter-feedback" role="status">{requestSent}</div>}
      {transferOpen && isOrganizer && <EventDialogPortal onClose={() => setTransferOpen(false)}><div className="fixed inset-x-4 bottom-4 z-[320] mx-auto max-w-[560px] rounded-3xl border border-white/10 bg-[var(--event-dialog-surface)] p-5 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-[11px] font-black uppercase tracking-[.16em] text-[#38bdf8]">Organizer recovery</p><h2 className="mt-1 text-xl font-black">Choose the next organizer</h2><p className="mt-2 text-sm text-[#a1a1aa]">They will manage schedule, confirmation, concerns and completion.</p></div><button type="button" aria-label="Close transfer organizer" onClick={() => setTransferOpen(false)}><X size={20} /></button></div><select value={transferMemberId} onChange={(event) => setTransferMemberId(event.target.value)} className="mt-4 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white"><option value="">Select a Circle member</option>{circle.members.filter((member) => member.id !== selected.organizerId).map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select><div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => setTransferOpen(false)} className="rounded-full border border-white/10 px-4 py-3 text-sm font-black">Cancel</button><button type="button" disabled={!transferMemberId || busy} onClick={transferOrganizer} className="rounded-full bg-white px-4 py-3 text-sm font-black text-black">{busy ? "Transferring…" : "Transfer organizer"}</button></div></div></EventDialogPortal>}
      {actionSheetOpen && <EventDialogPortal onClose={() => setActionSheetOpen(false)}><div className="event-action-backdrop" onClick={() => setActionSheetOpen(false)}><section role="dialog" aria-modal="true" aria-label="Add to the Event story" className="event-action-sheet" onClick={(event) => event.stopPropagation()}><div className="event-action-handle" /><header><div><p>{chapter === "before" ? "LET THE BUILD-UP BEGIN" : chapter === "during" ? "YOU HAD TO BE THERE" : "KEEP THE GOOD STUFF"}</p><h2>Add to the story<span aria-hidden="true">✦</span></h2><span>{chapter === "before" ? "A little hype. A little chaos. All your people." : chapter === "during" ? "The night's happening. Make it memorable." : "The moments and stories worth another look."}</span></div><button type="button" onClick={() => setActionSheetOpen(false)} aria-label="Close actions"><X size={23} /></button></header>
        <div className="event-action-grid">{(chapter === "before" ? [{label:"Add a moment", kind:"post", description:"Fits, prep and everything before."},{label:"Start a Dare", kind:"dare", description:"Give them a story to tell."},{label:"Make a Prediction", kind:"prediction", description:"Call it before it happens."},{label:"Ask a Truth", kind:"truth", description:"Ask what everyone is thinking."},{label:"Start a Rumour", kind:"rumour", description:"A little mystery for the Circle."},{label:"Make a Deal", kind:"deal", description:"Shake on the plan."},{label:"Make a Promise", kind:"promise", description:"Something worth keeping."}] : chapter === "during" ? [{label:"Add a live moment", kind:"post", description:"The photo everyone needs."},{label:"Voice reaction", kind:"voice", description:"Some things sound better."},{label:"Start a Dare", kind:"dare", description:"Give the night a new challenge."},{label:"Ask a Truth", kind:"truth", description:"Ask what everyone is thinking."},{label:"Make a Prediction", kind:"prediction", description:"Call the next plot twist."},{label:"Make a Deal", kind:"deal", description:"A new pact with your people."},{label:"Make a Promise", kind:"promise", description:"Something worth keeping."}] : [{label:"Add a memory", kind:"post", description:"There's always one more photo."},{label:"Relive the Event", kind:"relive", description:"The whole story, one more time."},{label:"Dare results", kind:"dare", description:"Revisit the proof."},{label:"Predictions", kind:"prediction", description:"See who called it."},{label:"Truth answers", kind:"truth", description:"The answers worth remembering."},{label:"Rumours & secrets", kind:"rumour", description:"How the story really went."},{label:"Deals & Promises", kind:"deal", description:"What was kept and settled."}]).map((item) => item.kind === "voice" ? <div key={item.kind} className="event-action-tile event-action-tile--voice"><span className="event-action-icon"><Mic size={30} /></span><strong>{item.label}</strong><small>{item.description}</small><EventVoiceRecorder disabled={busy} onRecorded={(recording) => { window.dispatchEvent(new CustomEvent("dare-event-voice-recorded", { detail: recording })); setActionSheetOpen(false); }} /></div> : <button key={item.kind} type="button" className={`event-action-tile event-action-tile--${item.kind}`} onClick={() => { setActionSheetOpen(false); if (item.kind === "post") mediaInputRef.current?.click(); else if (item.kind === "relive") window.dispatchEvent(new CustomEvent("dare-event-relive", { detail: { eventId: selected.id } })); else if (chapter === "after") document.getElementById("event-after-results")?.scrollIntoView({ behavior: "smooth" }); else if (item.kind === "dare") onCreateDare?.(selected.id); else onCreateInteraction?.(item.kind as "truth" | "prediction" | "rumour" | "deal" | "promise", selected.id); }}><span className="event-action-icon">{item.kind === "post" ? <Camera size={30} /> : item.kind === "dare" ? <Zap size={30} /> : item.kind === "prediction" ? <Telescope size={30} /> : item.kind === "truth" ? <MessageCircle size={30} /> : item.kind === "relive" ? <Play size={30} /> : item.kind === "deal" ? <Handshake size={30} /> : <Sparkles size={30} />}</span><strong>{item.label}</strong><small>{item.description}</small></button>)}</div>
      </section></div></EventDialogPortal>}
      {pendingMedia && <EventDialogPortal onClose={() => { if (!busy) { setPendingMedia(null); setCaption(""); } }}><div className="event-action-backdrop"><section role="dialog" aria-modal="true" aria-label="Add an Event moment" className="event-action-sheet event-media-composer"><header><div><p>{chapter.toUpperCase()} CHAPTER</p><h2>One for the story.</h2></div><button type="button" disabled={busy} aria-label="Cancel Event moment" onClick={() => { setPendingMedia(null); setCaption(""); }}><X size={22} /></button></header>{pendingMedia.preview.type === "video" ? <video src={pendingMedia.preview.url} controls playsInline /> : pendingMedia.preview.type === "audio" ? <audio src={pendingMedia.preview.url} controls /> : <img src={pendingMedia.preview.url} alt="Your Event moment preview" />}<label>Add a caption<textarea value={caption} maxLength={2000} disabled={busy} onChange={(e) => setCaption(e.target.value)} placeholder="What's the story?" /></label>{error && <p role="alert" className="chapter-error">{error}</p>}<button type="button" className="event-add-story" disabled={busy} onClick={() => void publishMedia()}>{busy ? "Sharing?" : "Share moment"}</button></section></div></EventDialogPortal>}
      {error && <p className="chapter-error" role="alert">{error}</p>}
    </div>
  </div>;
}

