"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Images, Mic, Pause, Play, RotateCcw, X, Zap } from "lucide-react";
import type { CircleMemory } from "@/backend/repositories/CircleRepository";
import type { CircleEventSummary, EventActivity } from "@/backend/types/circleEvents";
import { buildEventRecapMoments, summarizeEventResults, isEventResultResolved, type EventRecapMoment } from "@/lib/eventRecap";
import "./event-after.css";
import { EventDialogPortal } from "./EventDialogPortal";
import { EventMomentReplies } from "./EventMomentReplies";
import type { Circle } from "@/middleware/services/circles.service";

type Moment = EventRecapMoment;
const chapters = ["before", "during", "after"] as const;
const chapterTitles = ["The build-up", "The night, unfiltered", "The aftermath"];
const resultKinds = ["dare", "truth", "prediction", "rumour", "deal", "promise"];
const label = (value: string) => value.replaceAll("_", " ");
const text = (value: unknown) => typeof value === "string" ? value : "";
const resolved = isEventResultResolved;
const mediaType = (moment: Moment) => moment.mediaType || (/\.(mp4|mov|webm)(\?|$)/i.test(moment.mediaUrl) ? "video" : "image");

function MomentMedia({ moment, controls = false }: { moment: Moment; controls?: boolean }) {
  return mediaType(moment) === "video" ? <video src={moment.mediaUrl} controls={controls} playsInline preload="metadata" /> : mediaType(moment) === "audio" ? <div className="ea-audio"><Mic size={30} /><span>{moment.title || "A voice from the night"}</span>{controls && <audio src={moment.mediaUrl} controls />}</div> : <img src={moment.mediaUrl} alt={moment.title || "A moment from the Event"} loading="lazy" />;
}

export function EventAfterExperience({ event, activities, memories, coverUrl, onOpenActivity, onReplyToMoment, members = [], busy = false, error = "" }: {
  event: CircleEventSummary;
  activities: EventActivity[];
  memories: CircleMemory[];
  coverUrl?: string;
  members?: Circle["members"];
  busy?: boolean;
  error?: string;
  onOpenActivity?: (activity: EventActivity) => void;
  onReplyToMoment?: (moment: Moment) => void;
}) {
  const [reliving, setReliving] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [momentIndex, setMomentIndex] = useState(0);
  const [selectedMoment, setSelectedMoment] = useState<Moment | null>(null);
  const [filter, setFilter] = useState("all");
  const [showAllMoments, setShowAllMoments] = useState(false);
  const [showAllDares, setShowAllDares] = useState(false);
  const mediaRef = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const allMoments = useMemo(() => buildEventRecapMoments(memories, activities), [activities, memories]);
  const moments = allMoments.filter((moment) => moment.chapter === chapters[chapterIndex]);
  const activeMoment = moments[Math.min(momentIndex, Math.max(0, moments.length - 1))];
  const groups = summarizeEventResults(activities);
  const dare = groups.find((group) => group.kind === "dare");
  const prediction = groups.find((group) => group.kind === "prediction");
  const results = activities.filter((item) => resultKinds.includes(item.activityKind));
  const visuals = allMoments.filter((moment) => mediaType(moment) !== "audio");
  const gallery = allMoments.filter((moment) => filter !== "voice" || mediaType(moment) === "audio");
  const hero = coverUrl || visuals.find((moment) => mediaType(moment) === "image")?.mediaUrl;
  const dareResults = results.filter((item) => item.activityKind === "dare");
  const textResults = results.filter((item) => item.activityKind !== "dare");
  const close = () => { setReliving(false); setSelectedMoment(null); setPlaying(false); };
  const changeChapter = (index: number) => { setChapterIndex(index); setMomentIndex(0); };
  const advance = (direction: number) => {
    if (direction > 0 && momentIndex >= moments.length - 1) {
      if (chapterIndex < 2) changeChapter(chapterIndex + 1); else setPlaying(false);
    } else if (direction < 0 && momentIndex === 0) {
      if (chapterIndex > 0) changeChapter(chapterIndex - 1);
    } else setMomentIndex((index) => Math.max(0, index + direction));
  };
  useEffect(() => {
    if (!reliving) return;
    if (mediaRef.current) {
      if (playing) void mediaRef.current.play().catch(() => setPlaying(false)); else mediaRef.current.pause();
    }
    if (!playing) return;
    if (!activeMoment || mediaType(activeMoment) === "image") {
      const timer = window.setTimeout(() => advance(1), activeMoment ? 4500 : 2000);
      return () => window.clearTimeout(timer);
    }
  // Advancing must follow the current chapter and slide.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reliving, playing, momentIndex, chapterIndex, activeMoment?.id]);

  useEffect(() => {
    const openRecap = (message: Event) => {
      if ((message as CustomEvent<{ eventId: string }>).detail?.eventId !== event.id) return;
      setReliving(true); setChapterIndex(0); setMomentIndex(0); setPlaying(false);
    };
    window.addEventListener("dare-event-relive", openRecap);
    return () => window.removeEventListener("dare-event-relive", openRecap);
  }, [event.id]);
  const renderResult = (item: EventActivity, showMedia = true) => {
    const proof = allMoments.find((moment) => moment.id === item.id || (item.sourceId && moment.sourceId === item.sourceId));
    const completeDare = item.activityKind === "dare" && resolved(item);
    const visualProof = showMedia && proof && mediaType(proof) !== "audio" ? proof : null;
    return <article key={item.id} className={`ea-result ea-${item.activityKind} ${completeDare ? "ea-proof" : visualProof ? "ea-has-media" : ""}`}>
      {visualProof && <button className="ea-proof-media" type="button" onClick={() => setSelectedMoment(visualProof)} aria-label={`View ${item.activityKind} media`}><MomentMedia moment={visualProof} />{mediaType(visualProof) === "video" && <span className="ea-media-play"><Play fill="currentColor" /></span>}</button>}
      <div className="ea-result-body"><p className="ea-eyebrow">{label(item.activityKind)} · {resolved(item) ? "Resolved" : "Still open"}</p><h4>{text(item.metadata.title) || text(item.metadata.caption) || label(item.activityKind)}</h4>{(text(item.metadata.outcome) || text(item.metadata.body)) && <p>{text(item.metadata.outcome) || text(item.metadata.body)}</p>}{onOpenActivity && <button type="button" onClick={() => onOpenActivity(item)}>See the original <ArrowRight size={16} /></button>}</div>
    </article>;
  };

  return <div className="event-after">
    <div className="ea-stats"><div><strong>{dare ? `${dare.resolved}/${dare.resolved + dare.unresolved}` : "0"}</strong><span>Dares resolved</span></div><div><strong>{prediction ? `${prediction.resolved}/${prediction.resolved + prediction.unresolved}` : "0"}</strong><span>Predictions settled</span></div><div><strong>{allMoments.length}</strong><span>Moments</span></div></div>
    <section ref={galleryRef} className="ea-section"><div className="ea-section-title"><h3>The moments we keep</h3>{gallery.length > 1 && <button onClick={() => { if (filter === "voice") setFilter("all"); else setShowAllMoments((value) => !value); }} type="button">{filter === "voice" ? "Show all" : showAllMoments ? "Show carousel" : "View all"}</button>}</div>{gallery.length ? <div className={`ea-gallery ${showAllMoments ? "ea-gallery--all" : "ea-swipe-row"}`}>{gallery.map((moment) => <button key={moment.id} type="button" onClick={() => setSelectedMoment(moment)}><MomentMedia moment={moment} /><span>{moment.title || "Circle moment"}</span></button>)}</div> : null}</section>
    <button type="button" className="ea-primary" onClick={() => { setReliving(true); changeChapter(0); setPlaying(false); }}><Play fill="currentColor" size={22} />Relive the night</button>
    <section id="event-after-results" ref={resultsRef} className="ea-section"><div className="ea-section-title"><div><p className="ea-eyebrow">Proof first</p><h3>Dares and results</h3></div>{dareResults.length > 1 && <button type="button" onClick={() => setShowAllDares((value) => !value)}>{showAllDares ? "Show carousel" : "View all"}</button>}</div>{dareResults.length ? <div className={`ea-result-list ${showAllDares ? "ea-result-list--all" : "ea-swipe-row ea-result-carousel"}`}>{dareResults.map((item) => renderResult(item))}</div> : <p className="ea-empty">No Dare proof yet. Text results will appear below when the Circle resolves them.</p>}</section>
    {textResults.length > 0 && <section className="ea-section ea-text-results"><div className="ea-section-title"><div><p className="ea-eyebrow">What got settled</p><h3>The final word</h3></div></div><div className="ea-result-list">{textResults.map((item) => renderResult(item, false))}</div></section>}
    {(reliving || selectedMoment) && <EventDialogPortal onClose={close}><div className="ea-overlay" onClick={(event) => { if (event.target === event.currentTarget) close(); }}><div className="event-after ea-dialog" role="dialog" aria-modal="true" aria-label={selectedMoment ? "Event moment" : `Relive ${event.name}`} tabIndex={-1} ref={dialogRef}>
      <button className="ea-close" onClick={close} type="button" aria-label="Close recap or moment"><X size={22} /></button>
      {selectedMoment ? <><div className="ea-moment-full"><MomentMedia moment={selectedMoment} controls /></div><div className="ea-dialog-content"><p className="ea-eyebrow">{event.name}</p><h3>{selectedMoment.title || "One for the Circle."}</h3><p className="ea-muted">{new Date(selectedMoment.occurredAt).toLocaleString()} · {selectedMoment.chapter} chapter</p><EventMomentReplies activities={activities} momentId={selectedMoment.id} sourceId={selectedMoment.sourceId} members={members} busy={busy} error={error} /><button className="ea-text-button" type="button" onClick={() => { close(); galleryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>View all event moments <ArrowRight size={18} /></button></div></> : <>
        <div className="ea-recap-hero">{hero && <img src={hero} alt={`${event.name} cover`} />}<div><p className="ea-eyebrow">{event.name}</p><h2>One night.<br />Too many stories.</h2><p>{allMoments.length} moments · The complete story</p></div></div>
        <div className="ea-dialog-content"><p className="ea-eyebrow">0{chapterIndex + 1} / 03</p><h3>{chapterTitles[chapterIndex]}</h3><nav className="ea-progress" aria-label="Recap chapters">{chapters.map((chapter, index) => <button key={chapter} type="button" aria-label={`Jump to ${chapter}`} aria-current={index === chapterIndex ? "step" : undefined} onClick={() => changeChapter(index)} />)}</nav><p className="ea-muted">{chapterIndex === 0 ? "The plans, the predictions, the last-minute chaos." : chapterIndex === 1 ? "The moments that made the night." : "The results are in. The stories live on."}</p>
        <h4 className="ea-strip-title">{chapterIndex === 0 ? "Getting ready" : chapterIndex === 1 ? "From the night" : "The aftermath"}</h4>
        {moments.length ? <div className="ea-filmstrip">{moments.map((moment, index) => <button key={moment.id} type="button" className={index === momentIndex ? "is-selected" : ""} onClick={() => setMomentIndex(index)} aria-label={`Select ${moment.title || "moment"}`}><MomentMedia moment={moment} /><span>{moment.title || "A Circle moment"}</span></button>)}</div> : <p className="ea-empty">No media added to this chapter yet.</p>}
        {activeMoment && <div className="ea-recap-slide" aria-live="polite">{mediaType(activeMoment) === "video" ? <video key={activeMoment.id} ref={mediaRef} src={activeMoment.mediaUrl} controls playsInline onEnded={() => advance(1)} onPlay={() => setPlaying(true)} onPause={(event) => { if (!event.currentTarget.ended) setPlaying(false); }} /> : mediaType(activeMoment) === "audio" ? <audio key={activeMoment.id} ref={mediaRef} src={activeMoment.mediaUrl} controls onEnded={() => advance(1)} onPlay={() => setPlaying(true)} onPause={(event) => { if (!event.currentTarget.ended) setPlaying(false); }} /> : <img src={activeMoment.mediaUrl} alt={activeMoment.title || "Selected recap moment"} />}<p>{activeMoment.title || "A Circle moment"} · {momentIndex + 1}/{moments.length}</p></div>}
        <div className="ea-result-list">{results.filter((item) => item.chapter === chapters[chapterIndex]).map((item) => renderResult(item))}</div>
        <div className="ea-playback"><button type="button" onClick={() => advance(-1)} disabled={chapterIndex === 0 && momentIndex === 0} aria-label="Previous moment"><ChevronLeft /></button><button className="ea-play" type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "Pause recap" : "Play recap"}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button><button type="button" onClick={() => advance(1)} disabled={chapterIndex === 2 && momentIndex >= moments.length - 1} aria-label="Next moment"><ChevronRight /></button><button type="button" onClick={() => { changeChapter(0); setPlaying(false); }} aria-label="Restart recap"><RotateCcw size={18} /></button></div>
        <div className="ea-shortcuts"><button type="button" onClick={() => { close(); setFilter("all"); galleryRef.current?.scrollIntoView({ behavior: "smooth" }); }}><Images />All moments</button><button type="button" onClick={() => { close(); setFilter("voice"); galleryRef.current?.scrollIntoView({ behavior: "smooth" }); }}><Mic />Voice replies</button><button type="button" onClick={() => { close(); resultsRef.current?.scrollIntoView({ behavior: "smooth" }); }}><Zap />Dare results</button></div>
        <label className="ea-chapter-select">Jump to a chapter<select value={chapterIndex} onChange={(event) => changeChapter(Number(event.target.value))}>{chapterTitles.map((title, index) => <option value={index} key={title}>{title}</option>)}</select></label>
        </div></>}
    </div></div></EventDialogPortal>}
  </div>;
}




