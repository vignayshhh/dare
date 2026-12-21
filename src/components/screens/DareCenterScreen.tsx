"use client";

import { useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { dareCenterChapters as chapters, type CenterTarget } from "./dareCenterContent";
import { CinemaBackdrop, DareCenterScene } from "./DareCenterScene";
import { setShowcaseMode, useShowcaseMode } from "@/hooks/useShowcaseMode";
import "./dare-center.css";

const categories = ["All", "Start here", "Play", "Connect", "Discover"] as const;
type Category = typeof categories[number];

type Props = {
  onBack: () => void;
  onOpenCreate: () => void;
  onOpenDares: () => void;
  onOpenDaily: () => void;
  onOpenFeed: () => void;
  onOpenMain: () => void;
  onOpenAlerts: () => void;
  onOpenChat: () => void;
  onOpenBirthdayRoom: () => void;
  onOpenCircle: () => void;
};

export function DareCenterScreen(props: Props) {
  const showcaseMode = useShowcaseMode();
  const [active, setActive] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All");
  const scrollRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const chapter = active === null ? null : chapters[active];
  const targets: Record<CenterTarget, () => void> = { create: props.onOpenCreate, dares: props.onOpenDares, daily: props.onOpenDaily, feed: props.onOpenFeed, main: props.onOpenMain, alerts: props.onOpenAlerts, chat: props.onOpenChat, birthday: props.onOpenBirthdayRoom, circle: props.onOpenCircle };
  const matches = chapters.filter(item => (category === "All" || item.category === category) && `${item.label} ${item.title} ${item.body} ${item.example} ${item.reply} ${item.steps.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const navigate = (index: number | null) => {
    setActive(index);
    scrollRef.current?.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
  };
  const clearSearch = () => { setQuery(""); setCategory("All"); };

  return <div className="dare-center-screen" style={{ "--dc-accent": chapter?.accent || "#E799A9" } as CSSProperties}>
    <header className="dc-header">
      <button type="button" className="dc-back" onClick={() => chapter ? navigate(null) : props.onBack()} aria-label={chapter ? "All features" : "Back"}><ArrowLeft size={20} /></button>
      <h1>Dare Center</h1>
      <span>{chapter ? `${String(active! + 1).padStart(2, "0")} / ${chapters.length}` : "Explore"}</span>
    </header>
    <div className="dc-scroll" ref={scrollRef}>
      <div className="dc-showcase-row"><button type="button" className="dc-showcase-toggle" aria-pressed={showcaseMode} aria-label={process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === "true" ? "Showcase mode always on for this preview site" : `Showcase mode ${showcaseMode ? "on" : "off"}. Toggle sample content across the app`} disabled={process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === "true"} onClick={() => setShowcaseMode(!showcaseMode)}><span>{process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === "true" ? "Showcase mode always on" : "Showcase mode"}</span><span className="dc-showcase-track"><span className="dc-showcase-thumb" /></span></button></div>
      <main className={`dc-main ${chapter ? "dc-main--chapter" : ""}`}>
        {chapter ? <div key={chapter.id} className="dc-detail">
          <CinemaBackdrop id={chapter.id} eager />
          <div className="dc-chapter-meta"><span>{chapter.label}</span>{chapter.preview && <span>Preview</span>}</div>
          <h2 ref={titleRef} tabIndex={-1}>{chapter.title}</h2>
          <p className="dc-body">{chapter.body}</p>
          <DareCenterScene chapter={chapter} />
          <section className="dc-how" aria-label="How it works"><ol>{chapter.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol></section>
          <button type="button" className="dc-primary" data-testid="dare-center-destination" onClick={targets[chapter.target]}>{chapter.cta}<ArrowRight size={21} /></button>
          {chapter.preview ? <p className="dc-preview-note">{chapter.note}</p> : <details className="dc-note"><summary>Good to know</summary><p>{chapter.note}</p></details>}
          <nav className="dc-pager" aria-label="Feature tour"><button type="button" aria-label="Previous feature" disabled={active === 0} onClick={() => navigate(active! - 1)}><ArrowLeft size={17} /> Previous</button><button type="button" onClick={() => navigate(null)}>All features</button><button type="button" aria-label="Next feature" disabled={active === chapters.length - 1} onClick={() => navigate(active! + 1)}>Next <ArrowRight size={17} /></button></nav>
        </div> : <>
          <section className="dc-intro"><span className="dc-eyebrow">Your friends. More plot.</span><h2 ref={titleRef} tabIndex={-1}>Good times.<br />Start here<span>.</span></h2><p>Pick a feature. See it in action.</p></section>
          <button type="button" className="dc-featured" onClick={() => navigate(0)} aria-label="Start the Dare tour"><CinemaBackdrop id="map" /><span className="dc-featured-copy"><span className="dc-eyebrow">The quick tour</span><strong>One message.<br />A whole story.</strong><span className="dc-featured-link">Meet Dare <ArrowRight size={21} /></span></span><span className="dc-featured-art" aria-hidden="true"><span>bet you won’t</span><span>watch me <ArrowRight size={17} /></span></span></button>
          <div className="dc-browse-heading"><h3>Find your thing</h3><span>{chapters.length} ways in</span></div>
          <label className="dc-search"><Search size={19} /><input type="search" aria-label="Find a feature" placeholder="Find a feature…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button type="button" aria-label="Clear search" onClick={clearSearch}><X size={17} /></button>}</label>
          <nav className="dc-filters" aria-label="Feature categories">{categories.map(item => <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</nav>
          <p className="dc-result-count" aria-live="polite">{matches.length} {matches.length === 1 ? "feature" : "features"}{category !== "All" ? ` · ${category}` : " to explore"}</p>
          <div className="dc-grid">{matches.map(item => { const Icon = item.icon; return <button type="button" className="dc-tile" aria-label={`Explore ${item.label}`} key={item.id} onClick={() => navigate(chapters.indexOf(item))} style={{ "--dc-tile-accent": item.accent } as CSSProperties}><CinemaBackdrop id={item.id} compact /><span className="dc-tile-top"><Icon size={25} strokeWidth={1.65} /><ArrowRight size={17} /></span><strong>{item.label}</strong><span className="dc-tile-copy">{item.title}</span></button>; })}</div>
          {!matches.length && <div className="dc-empty"><Search size={30} /><h3>No plot twists found.</h3><p>Try another word, or explore every feature.</p><button type="button" className="dc-primary" onClick={clearSearch}>Clear search <ArrowRight size={18} /></button></div>}
          <p className="dc-signoff">Less “what now?” More “remember when?”</p>
        </>}
      </main>
    </div>
  </div>;
}

